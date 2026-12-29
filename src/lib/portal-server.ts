import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { clearSession, useSession } from "@tanstack/react-start/server";
import { MongoClient, ObjectId, type Db, type Document } from "mongodb";
import { z } from "zod";
import {
  courses,
  difficultyLevels,
  questionFormats,
  type DifficultyLevel,
  type QuestionFormat,
} from "@/lib/courses";
import { initialQuestions } from "@/lib/question-seed.server";
import type { AccessOption, PortalQuestion, PublicQuestion } from "@/lib/portal-types";
import { summarizeStudyProgress } from "@/lib/study-progress";

type UserDocument = Document & {
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: "student" | "admin";
  createdAt: Date;
};

type QuestionDocument = Document &
  Omit<PortalQuestion, "id" | "createdAt"> & {
    _id: ObjectId;
    createdAt: Date;
    sourceKey?: string;
    deletedAt?: Date;
  };

type AccessDocument = Document & {
  _id: string;
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  isFree: boolean;
  priceNaira: number;
};

type EntitlementDocument = Document & {
  userId: ObjectId;
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  grantedBy: ObjectId;
  grantedAt: Date;
};

type PaymentDocument = Document & {
  _id: ObjectId;
  userId: ObjectId;
  email: string;
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  amountNaira: number;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
  reviewedAt?: Date;
  reviewedBy?: ObjectId;
};

type ExamSubmissionDocument = Document & {
  _id: ObjectId;
  userId: ObjectId;
  email: string;
  examId: ObjectId;
  responses: { questionId: ObjectId; answer: string | number | null }[];
  submittedAt: Date;
  reviewStatus: "pending" | "reviewed" | "not-required";
  score?: number;
  feedback?: string;
};

type SessionData = { userId?: string };

type AdminQuestion = Omit<PortalQuestion, "createdAt"> & { createdAt: string };

const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
const formatSchema = z.enum(["mcq", "essay", "practicals"]);
const difficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const embeddedImagePattern = /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/]+={0,2}$/i;
const courseSlugSchema = z
  .string()
  .refine((slug) => courses.some((course) => course.slug === slug), "Choose a valid course.");

let clientPromise: Promise<MongoClient> | undefined;
let indexesPromise: Promise<void> | undefined;

function getSessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  return {
    password,
    name: "pathcbt-session",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

async function getDb() {
  const uri = process.env["MONGODB_URI"];
  const dbName = process.env["MONGODB_DB"];
  if (!uri || !dbName) {
    throw new Error("Set MONGODB_URI and MONGODB_DB in the server environment.");
  }
  clientPromise ??= new MongoClient(uri).connect();
  const client = await clientPromise;
  const db = client.db(dbName);
  indexesPromise ??= initializeDatabase(db);
  await indexesPromise;
  return db;
}

async function initializeDatabase(db: Db) {
  const users = db.collection<UserDocument>("users");
  const questions = db.collection<QuestionDocument>("questions");
  const access = db.collection<AccessDocument>("access");
  const entitlements = db.collection<EntitlementDocument>("entitlements");
  const payments = db.collection<PaymentDocument>("payments");
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    questions.createIndex({ sourceKey: 1 }, { unique: true, sparse: true }),
    questions.createIndex({ courseSlug: 1, format: 1, difficulty: 1 }),
    entitlements.createIndex(
      { userId: 1, courseSlug: 1, format: 1, difficulty: 1 },
      { unique: true },
    ),
    payments.createIndex({ status: 1, createdAt: -1 }),
    db
      .collection<ExamSubmissionDocument>("examSubmissions")
      .createIndex({ userId: 1, submittedAt: -1 }),
  ]);
  await Promise.all(
    initialQuestions.map((question, index) => {
      const sourceKey = `initial-question-${index + 1}`;
      return questions.updateOne(
        { sourceKey },
        {
          $setOnInsert: {
            ...question,
            sourceKey,
            createdAt: new Date(),
          },
        },
        { upsert: true },
      );
    }),
  );
}

async function makePasswordHash(password: string, salt: string) {
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
  return derivedKey.toString("hex");
}

async function validatePassword(password: string, user?: UserDocument) {
  const salt = user?.passwordSalt ?? "pathcbt-fixed-dummy-salt";
  const expected = user?.passwordHash ?? "0".repeat(128);
  const actual = await makePasswordHash(password, salt);
  const actualBytes = Buffer.from(actual, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  const matches =
    actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
  return Boolean(user && matches);
}

async function currentUser(db: Db) {
  const session = await useSession<SessionData>(getSessionConfig());
  const userId = session.data.userId;
  if (!userId || !ObjectId.isValid(userId)) return null;
  const user = await db.collection<UserDocument>("users").findOne({
    _id: new ObjectId(userId),
  });
  return user ? { user, userId: new ObjectId(userId) } : null;
}

async function requireUser(db: Db) {
  const auth = await currentUser(db);
  if (!auth) throw new Error("Sign in to continue.");
  return auth;
}

async function requireAdmin(db: Db) {
  const auth = await requireUser(db);
  if (auth.user.role !== "admin") throw new Error("Administrator access is required.");
  return auth;
}

function accessKey(courseSlug: string, format: QuestionFormat, difficulty: DifficultyLevel) {
  return `${courseSlug}:${format}:${difficulty}`;
}

function defaultAccess(
  courseSlug: string,
  format: QuestionFormat,
  difficulty: DifficultyLevel,
): AccessDocument {
  return {
    _id: accessKey(courseSlug, format, difficulty),
    courseSlug,
    format,
    difficulty,
    isFree: format === "mcq" && difficulty === 1,
    priceNaira: 2000,
  };
}

async function getAccessOptions(db: Db, userId?: ObjectId): Promise<AccessOption[]> {
  const accesses = await db.collection<AccessDocument>("access").find().toArray();
  const accessMap = new Map(accesses.map((item) => [item._id, item]));
  const entitlements = userId
    ? await db.collection<EntitlementDocument>("entitlements").find({ userId }).toArray()
    : [];
  const entitlementKeys = new Set(
    entitlements.map((item) => accessKey(item.courseSlug, item.format, item.difficulty)),
  );
  const questions = db.collection<QuestionDocument>("questions");
  return Promise.all(
    courses.flatMap((course) =>
      questionFormats.flatMap((format) =>
        difficultyLevels.map(async (difficulty) => {
          const key = accessKey(course.slug, format.value, difficulty);
          const policy = accessMap.get(key) ?? defaultAccess(course.slug, format.value, difficulty);
          const questionCount = await questions.countDocuments({
            courseSlug: course.slug,
            format: format.value,
            difficulty,
            deletedAt: { $exists: false },
          });
          return {
            courseSlug: course.slug,
            format: format.value,
            difficulty,
            isFree: policy.isFree,
            priceNaira: policy.priceNaira,
            questionCount,
            hasAccess: policy.isFree || entitlementKeys.has(key),
          };
        }),
      ),
    ),
  );
}

const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(10).max(128),
});

export const registerStudent = createServerFn({ method: "POST" })
  .validator(registerSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const salt = randomBytes(16).toString("hex");
    try {
      const result = await db.collection<UserDocument>("users").insertOne({
        email: data.email,
        passwordSalt: salt,
        passwordHash: await makePasswordHash(data.password, salt),
        role: "student",
        createdAt: new Date(),
      });
      const session = await useSession<SessionData>(getSessionConfig());
      await session.update({ userId: result.insertedId.toHexString() });
      return { user: { email: data.email, role: "student" as const } };
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) {
        throw new Error("An account with this email already exists.");
      }
      throw error;
    }
  });

export const signIn = createServerFn({ method: "POST" })
  .validator(registerSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const user = await db.collection<UserDocument>("users").findOne({ email: data.email });
    if (!(await validatePassword(data.password, user ?? undefined))) {
      throw new Error("Email or password is incorrect.");
    }
    if (!user) throw new Error("Email or password is incorrect.");
    const session = await useSession<SessionData>(getSessionConfig());
    await session.update({ userId: user._id.toHexString() });
    return { user: { email: user.email, role: user.role } };
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  await clearSession(getSessionConfig());
  return { success: true };
});

export const getPortalSnapshot = createServerFn({ method: "GET" }).handler(async () => {
  const db = await getDb();
  const auth = await currentUser(db);
  const [options, studyProgress] = await Promise.all([
    getAccessOptions(db, auth?.userId),
    auth?.user.role === "student"
      ? db
          .collection<ExamSubmissionDocument>("examSubmissions")
          .aggregate<{ date: string; count: number }>([
            { $match: { userId: auth.userId } },
            {
              $project: {
                date: {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    date: "$submittedAt",
                    timezone: "UTC",
                  },
                },
              },
            },
            { $group: { _id: "$date", count: { $sum: 1 } } },
            { $project: { _id: 0, date: "$_id", count: 1 } },
            { $sort: { date: -1 } },
          ])
          .toArray()
          .then(summarizeStudyProgress)
      : Promise.resolve(null),
  ]);
  return {
    user: auth ? { email: auth.user.email, role: auth.user.role } : null,
    studyProgress,
    courses: courses.map(({ slug, title }) => ({ slug, title })),
    options,
    paymentAccount: {
      whatsappNumber: "2347044674997",
      bank: "UBA",
      accountName: "Libicon and Hebb Limited",
      accountNumber: "1030259631",
      accounts: [
        { bank: "UBA", accountName: "Libicon and Hebb Limited", accountNumber: "1030259631" },
        { bank: "First Bank of Nigeria", accountName: "Libicon and Hebb Limited", accountNumber: "2049020724" },
        { bank: "FCMB", accountName: "Libicon and Hebb Limited", accountNumber: "2008631537" },
        { bank: "Stanbic IBTC", accountName: "Libicon and Hebb", accountNumber: "0034404202" },
      ],
    },
  };
});

const questionInputSchema = z
  .object({
    courseSlug: courseSlugSchema,
    format: formatSchema,
    difficulty: difficultySchema,
    prompt: z.string().trim().min(5).max(5000),
    imageUrl: z
      .string()
      .trim()
      .max(2_000_100)
      .refine(
        (value) => value === "" || /^https?:\/\//i.test(value) || embeddedImagePattern.test(value),
        "Image must be a public http(s) link or a JPG, PNG, WebP, or GIF from a Question Pack.",
      )
      .default(""),
    options: z.array(z.string().trim().min(1).max(500)).max(8).default([]),
    answerIndex: z.number().int().nullable().default(null),
    modelAnswer: z.string().trim().max(10000).default(""),
  })
  .superRefine((question, context) => {
    if (question.format === "mcq") {
      if (question.options.length < 2) {
        context.addIssue({
          code: "custom",
          path: ["options"],
          message: "MCQs need at least two answer options.",
        });
      }
      if (
        question.answerIndex === null ||
        question.answerIndex >= question.options.length ||
        question.answerIndex < 0
      ) {
        context.addIssue({
          code: "custom",
          path: ["answerIndex"],
          message: "Select the correct MCQ answer.",
        });
      }
    } else if (question.options.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Only MCQs can have multiple-choice options.",
      });
    }
  });
const questionArraySchema = z.array(questionInputSchema).min(1).max(500);

export const saveAdminQuestions = createServerFn({ method: "POST" })
  .validator(questionArraySchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    await requireAdmin(db);
    const documents = data.map((question) => ({
      ...question,
      createdAt: new Date(),
    }));
    const result = await db.collection("questions").insertMany(documents);
    return { inserted: result.insertedCount };
  });

export const getAdminDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const db = await getDb();
  const admin = await requireAdmin(db);
  const [questionDocs, students, paymentDocs, reviewDocs] = await Promise.all([
    db
      .collection<QuestionDocument>("questions")
      .find({ deletedAt: { $exists: false } })
      .sort({ courseSlug: 1, format: 1, difficulty: 1 })
      .toArray(),
    db
      .collection<UserDocument>("users")
      .find({ role: "student" }, { projection: { email: 1, role: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray(),
    db.collection<PaymentDocument>("payments").find().sort({ createdAt: -1 }).limit(200).toArray(),
    db
      .collection<ExamSubmissionDocument>("examSubmissions")
      .find({ reviewStatus: "pending" })
      .sort({ submittedAt: -1 })
      .limit(100)
      .toArray(),
  ]);
  const entitlements = await db.collection<EntitlementDocument>("entitlements").find().toArray();
  const accessOptions = await getAccessOptions(db);
  const reviewQuestionIds = reviewDocs.flatMap((submission) =>
    submission.responses.map((response) => response.questionId),
  );
  const reviewQuestions = reviewQuestionIds.length
    ? await db
        .collection<QuestionDocument>("questions")
        .find({ _id: { $in: reviewQuestionIds } })
        .toArray()
    : [];
  const reviewQuestionMap = new Map(
    reviewQuestions.map((question) => [question._id.toHexString(), question]),
  );
  return {
    adminEmail: admin.user.email,
    questions: questionDocs.map((question): AdminQuestion => ({
      id: question._id.toHexString(),
      courseSlug: question.courseSlug,
      format: question.format,
      difficulty: question.difficulty,
      prompt: question.prompt,
      imageUrl: question.imageUrl ?? "",
      options: question.options,
      answerIndex: question.answerIndex,
      modelAnswer: question.modelAnswer,
      createdAt: question.createdAt.toISOString(),
    })),
    policies: accessOptions,
    students: students.map((student) => ({
      email: student.email,
      access: entitlements
        .filter((entitlement) => entitlement.userId.equals(student._id))
        .map(({ courseSlug, format, difficulty }) => accessKey(courseSlug, format, difficulty)),
    })),
    payments: paymentDocs.map((payment) => ({
      id: payment._id.toHexString(),
      email: payment.email,
      courseSlug: payment.courseSlug,
      format: payment.format,
      difficulty: payment.difficulty,
      amountNaira: payment.amountNaira,
      status: payment.status,
      createdAt: payment.createdAt.toISOString(),
    })),
    writtenSubmissions: reviewDocs.map((submission) => ({
      id: submission._id.toHexString(),
      email: submission.email,
      submittedAt: submission.submittedAt.toISOString(),
      responses: submission.responses.map((response) => {
        const question = reviewQuestionMap.get(response.questionId.toHexString());
        return {
          prompt: question?.prompt ?? "Question no longer available.",
          format: question?.format ?? "essay",
          answer: response.answer,
          modelAnswer: question?.modelAnswer ?? "",
        };
      }),
    })),
    courses: courses.map(({ slug, title }) => ({ slug, title })),
    formats: questionFormats.map(({ value, label }) => ({ value, label })),
  };
});

const policyInputSchema = z
  .object({
    courseSlug: courseSlugSchema,
    format: formatSchema,
    difficulty: difficultySchema,
    isFree: z.boolean(),
    priceNaira: z.number().int().min(0).max(100000000),
  })
  .superRefine((policy, context) => {
    if (!policy.isFree && policy.priceNaira < 1) {
      context.addIssue({
        code: "custom",
        path: ["priceNaira"],
        message: "Paid access must have a price greater than zero.",
      });
    }
  });

export const updateAccessPolicy = createServerFn({ method: "POST" })
  .validator(policyInputSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    await requireAdmin(db);
    const difficulty = data.difficulty;
    await db.collection<AccessDocument>("access").updateOne(
      { _id: accessKey(data.courseSlug, data.format, difficulty) },
      {
        $set: {
          courseSlug: data.courseSlug,
          format: data.format,
          difficulty,
          isFree: data.isFree,
          priceNaira: data.priceNaira,
        },
      },
      { upsert: true },
    );
    return { success: true };
  });

const studentAccessSchema = z.object({
  email: emailSchema,
  courseSlug: courseSlugSchema,
  format: formatSchema,
  difficulty: difficultySchema,
  hasAccess: z.boolean(),
});

export const setStudentAccess = createServerFn({ method: "POST" })
  .validator(studentAccessSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const admin = await requireAdmin(db);
    const student = await db
      .collection<UserDocument>("users")
      .findOne({ email: data.email, role: "student" });
    if (!student) throw new Error("No student account was found for that email.");
    const entitlement = {
      userId: student._id,
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty: data.difficulty,
    };
    if (data.hasAccess) {
      await db
        .collection<EntitlementDocument>("entitlements")
        .updateOne(
          entitlement,
          { $set: { ...entitlement, grantedBy: admin.userId, grantedAt: new Date() } },
          { upsert: true },
        );
    } else {
      await db.collection<EntitlementDocument>("entitlements").deleteOne(entitlement);
    }
    return { success: true };
  });

const paymentInputSchema = z.object({
  courseSlug: courseSlugSchema,
  format: formatSchema,
  difficulty: difficultySchema,
});

export const createPaymentRequest = createServerFn({ method: "POST" })
  .validator(paymentInputSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const auth = await requireUser(db);
    const difficulty = data.difficulty;
    const key = accessKey(data.courseSlug, data.format, difficulty);
    const questionCount = await db.collection<QuestionDocument>("questions").countDocuments({
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty,
      deletedAt: { $exists: false },
    });
    if (questionCount === 0) throw new Error("Questions are not available for this exam yet.");
    const policy =
      (await db.collection<AccessDocument>("access").findOne({ _id: key })) ??
      defaultAccess(data.courseSlug, data.format, difficulty);
    const existing = await db.collection<EntitlementDocument>("entitlements").findOne({
      userId: auth.userId,
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty,
    });
    if (policy.isFree || existing) throw new Error("This exam is already included in your access.");
    if (policy.priceNaira <= 0)
      throw new Error("Ask the administrator to configure a price before requesting access.");
    const payments = db.collection<PaymentDocument>("payments");
    const pending = await payments.findOne({
      userId: auth.userId,
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty,
      status: "pending",
    });
    const paymentId = pending?._id ?? new ObjectId();
    if (!pending) {
      await payments.insertOne({
        _id: paymentId,
        userId: auth.userId,
        email: auth.user.email,
        courseSlug: data.courseSlug,
        format: data.format,
        difficulty,
        amountNaira: policy.priceNaira,
        status: "pending",
        createdAt: new Date(),
      });
    }
    return {
      paymentId: paymentId.toHexString(),
      amountNaira: pending?.amountNaira ?? policy.priceNaira,
      email: auth.user.email,
      courseTitle:
        courses.find((course) => course.slug === data.courseSlug)?.title ?? data.courseSlug,
    };
  });

const reviewPaymentSchema = z.object({
  paymentId: z.string().refine(ObjectId.isValid),
  status: z.enum(["approved", "rejected"]),
});

export const reviewPayment = createServerFn({ method: "POST" })
  .validator(reviewPaymentSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const admin = await requireAdmin(db);
    const payments = db.collection<PaymentDocument>("payments");
    const payment = await payments.findOne({
      _id: new ObjectId(data.paymentId),
      status: "pending",
    });
    if (!payment) throw new Error("This payment request is no longer pending.");
    await payments.updateOne(
      { _id: payment._id, status: "pending" },
      { $set: { status: data.status, reviewedAt: new Date(), reviewedBy: admin.userId } },
    );
    if (data.status === "approved") {
      const entitlement = {
        userId: payment.userId,
        courseSlug: payment.courseSlug,
        format: payment.format,
        difficulty: payment.difficulty,
      };
      await db
        .collection<EntitlementDocument>("entitlements")
        .updateOne(
          entitlement,
          { $set: { ...entitlement, grantedBy: admin.userId, grantedAt: new Date() } },
          { upsert: true },
        );
    }
    return { success: true };
  });

const reviewSubmissionSchema = z.object({
  submissionId: z.string().refine(ObjectId.isValid),
  score: z.number().int().min(0).max(100),
  feedback: z.string().trim().max(5000).default(""),
});

export const reviewWrittenSubmission = createServerFn({ method: "POST" })
  .validator(reviewSubmissionSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const admin = await requireAdmin(db);
    const submissions = db.collection<ExamSubmissionDocument>("examSubmissions");
    const submissionId = new ObjectId(data.submissionId);
    const result = await submissions.updateOne(
      { _id: submissionId, reviewStatus: "pending" },
      {
        $set: {
          reviewStatus: "reviewed",
          score: data.score,
          feedback: data.feedback,
          reviewedAt: new Date(),
          reviewedBy: admin.userId,
        },
      },
    );
    if (result.matchedCount === 0)
      throw new Error("This written submission is no longer awaiting review.");
    return { success: true };
  });

const examInputSchema = z.object({
  courseSlug: courseSlugSchema,
  format: formatSchema,
  difficulty: difficultySchema,
});

export const startStudentExam = createServerFn({ method: "POST" })
  .validator(examInputSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const auth = await requireUser(db);
    const difficulty = data.difficulty;
    const key = accessKey(data.courseSlug, data.format, difficulty);
    const policy =
      (await db.collection<AccessDocument>("access").findOne({ _id: key })) ??
      defaultAccess(data.courseSlug, data.format, difficulty);
    const grant = await db.collection<EntitlementDocument>("entitlements").findOne({
      userId: auth.userId,
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty,
    });
    if (!policy.isFree && !grant) return { kind: "locked" as const };
    const docs = await db
      .collection<QuestionDocument>("questions")
      .find({
        deletedAt: { $exists: false },
        courseSlug: data.courseSlug,
        format: data.format,
        difficulty,
      })
      .toArray();
    if (docs.length === 0) return { kind: "empty" as const };
    const examId = new ObjectId();
    await db.collection("examAttempts").insertOne({
      _id: examId,
      userId: auth.userId,
      questionIds: docs.map((question) => question._id),
      courseSlug: data.courseSlug,
      format: data.format,
      difficulty,
      startedAt: new Date(),
      status: "active",
    });
    const questions: PublicQuestion[] = docs.map((question) => ({
      id: question._id.toHexString(),
      courseSlug: question.courseSlug,
      format: question.format,
      difficulty: question.difficulty,
      prompt: question.prompt,
      imageUrl: question.imageUrl ?? "",
      options: question.options,
      createdAt: question.createdAt.toISOString(),
    }));
    return {
      kind: "ready" as const,
      examId: examId.toHexString(),
      courseTitle:
        courses.find((course) => course.slug === data.courseSlug)?.title ?? data.courseSlug,
      minutes: courses.find((course) => course.slug === data.courseSlug)?.minutes ?? 30,
      questions,
    };
  });

const submitExamSchema = z.object({
  examId: z.string().refine(ObjectId.isValid),
  answers: z
    .array(
      z.object({
        questionId: z.string().refine(ObjectId.isValid),
        answer: z.union([z.string().max(10000), z.number().int().min(0)]).nullable(),
      }),
    )
    .max(500),
});

export const submitStudentExam = createServerFn({ method: "POST" })
  .validator(submitExamSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    const auth = await requireUser(db);
    const attempts = db.collection("examAttempts");
    const attempt = await attempts.findOne({
      _id: new ObjectId(data.examId),
      userId: auth.userId,
      status: "active",
    });
    if (!attempt || !Array.isArray(attempt["questionIds"]))
      throw new Error("This exam is not active.");
    const submittedIds = new Set(data.answers.map((item) => item.questionId));
    const allowedIds = attempt["questionIds"].map((id: ObjectId) => id.toHexString());
    if (
      submittedIds.size !== allowedIds.length ||
      allowedIds.some((id: string) => !submittedIds.has(id))
    ) {
      throw new Error("The submitted answers do not match this exam.");
    }
    const questionIds = allowedIds.map((id: string) => new ObjectId(id));
    const docs = await db
      .collection<QuestionDocument>("questions")
      .find({ _id: { $in: questionIds } })
      .toArray();
    const answerMap = new Map(data.answers.map((item) => [item.questionId, item.answer]));
    let correct = 0;
    let autoGradable = 0;
    let needsReview = 0;
    const responses = docs.map((question) => {
      const answer = answerMap.get(question._id.toHexString()) ?? null;
      if (question.format === "mcq" && question.answerIndex !== null) {
        autoGradable += 1;
        if (answer === question.answerIndex) correct += 1;
      } else {
        needsReview += 1;
      }
      return { questionId: question._id, answer };
    });
    await db.collection("examSubmissions").insertOne({
      examId: attempt._id,
      userId: auth.userId,
      email: auth.user.email,
      responses,
      submittedAt: new Date(),
      reviewStatus: needsReview > 0 ? "pending" : "not-required",
    });
    await attempts.updateOne(
      { _id: attempt._id },
      { $set: { status: "submitted", submittedAt: new Date() } },
    );
    return { correct, autoGradable, needsReview };
  });

const questionIdSchema = z.object({
  questionId: z.string().refine(ObjectId.isValid),
});

export const deleteAdminQuestion = createServerFn({ method: "POST" })
  .validator(questionIdSchema)
  .handler(async ({ data }) => {
    const db = await getDb();
    await requireAdmin(db);
    const result = await db.collection<QuestionDocument>("questions").updateOne(
      { _id: new ObjectId(data.questionId), deletedAt: { $exists: false } },
      { $set: { deletedAt: new Date() } },
    );
    if (result.matchedCount === 0) throw new Error("Question was not found or was already deleted.");
    return { success: true };
  });

export const portalFormats = questionFormats;
export const portalDifficultyLevels = difficultyLevels;
