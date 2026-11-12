import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, BookOpen, Check, ClipboardCheck, CreditCard, FileUp, LoaderCircle, LockKeyhole, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { courses, difficultyLevels, questionFormats, type DifficultyLevel, type QuestionFormat } from "@/lib/courses";
import { parseQuestionFile, type ImportedQuestion } from "@/lib/question-import";
import {
  deleteAdminQuestion,
  getAdminDashboard,
  getPortalSnapshot,
  reviewPayment,
  reviewWrittenSubmission,
  saveAdminQuestions,
  setStudentAccess,
  updateAccessPolicy,
} from "@/lib/portal-server";

export const Route = createFileRoute("/admin")({
  loader: async () => {
    const snapshot = await getPortalSnapshot();
    const dashboard = snapshot.user?.role === "admin" ? await getAdminDashboard() : null;
    return { snapshot, dashboard };
  },
  head: () => ({ meta: [{ title: "Admin dashboard — PathCBT" }] }),
  component: AdminPage,
});

type Dashboard = NonNullable<ReturnType<typeof Route.useLoaderData>["dashboard"]>;
type AdminTab = "questions" | "access" | "payments" | "reviews" | "students";

function AdminPage() {
  const { snapshot, dashboard: initialDashboard } = Route.useLoaderData();
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [tab, setTab] = useState<AdminTab>("questions");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const reload = async () => {
    const result = await getAdminDashboard();
    setDashboard(result);
    await router.invalidate();
  };

  const perform = async (action: () => Promise<unknown>, successMessage: string): Promise<boolean> => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await action();
      await reload();
      setNotice(successMessage);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The action could not be completed.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!snapshot.user) {
    return <AdminNotice title="Administrator sign in required" message="Sign in with an administrator account to manage the question bank, pricing and student access." />;
  }
  if (snapshot.user.role !== "admin" || !dashboard) {
    return <AdminNotice title="Admin access only" message={`Signed in as ${snapshot.user.email}. This account does not have administrator permissions.`} />;
  }

  const tabs: { value: AdminTab; label: string; icon: typeof BookOpen }[] = [
    { value: "questions", label: "Questions", icon: BookOpen },
    { value: "access", label: "Pricing & access", icon: LockKeyhole },
    { value: "payments", label: "Payments", icon: CreditCard },
    { value: "reviews", label: "Written review", icon: ClipboardCheck },
    { value: "students", label: "Students", icon: Users },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white" aria-label="Back to portal">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">PathCBT administration</p>
              <h1 className="font-display text-2xl font-bold">Admin dashboard</h1>
            </div>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">{dashboard.adminEmail}</span>
        </header>

        <nav className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
          {tabs.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === value ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              <Icon className="h-4 w-4" /> {label}
              {value === "payments" && dashboard.payments.filter((payment) => payment.status === "pending").length > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs ${tab === value ? "bg-white/20" : "bg-amber-100 text-amber-800"}`}>
                  {dashboard.payments.filter((payment) => payment.status === "pending").length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {(error || notice) && (
          <p role={error ? "alert" : "status"} className={`mb-4 rounded-xl px-4 py-3 text-sm ${error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
            {error || notice}
          </p>
        )}

        {tab === "questions" && (
          <QuestionManager dashboard={dashboard} busy={busy} perform={perform} />
        )}
        {tab === "access" && (
          <AccessManager dashboard={dashboard} busy={busy} perform={perform} />
        )}
        {tab === "payments" && (
          <PaymentManager dashboard={dashboard} busy={busy} perform={perform} />
        )}
        {tab === "reviews" && (
          <WrittenReviewManager dashboard={dashboard} busy={busy} perform={perform} />
        )}
        {tab === "students" && (
          <StudentManager dashboard={dashboard} busy={busy} perform={perform} />
        )}
      </div>
    </main>
  );
}

function AdminNotice({ title, message }: { title: string; message: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft">
        <ShieldCheck className="mx-auto h-8 w-8 text-primary" />
        <h1 className="mt-4 font-display text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <Link to="/account" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white">Go to sign in</Link>
      </section>
    </main>
  );
}

function QuestionManager({
  dashboard,
  busy,
  perform,
}: {
  dashboard: Dashboard;
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const [courseSlug, setCourseSlug] = useState(courses[0]?.slug ?? "");
  const [format, setFormat] = useState<QuestionFormat>("mcq");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(1);
  const [prompt, setPrompt] = useState("");
  const [optionsText, setOptionsText] = useState("");
  const [answerIndex, setAnswerIndex] = useState(0);
  const [modelAnswer, setModelAnswer] = useState("");
  const [questionError, setQuestionError] = useState("");
  const [filterCourse, setFilterCourse] = useState("all");

  const addOne = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuestionError("");
    const options = format === "mcq" ? optionsText.split("\n").map((item) => item.trim()).filter(Boolean) : [];
    const question: ImportedQuestion = {
      courseSlug,
      format,
      difficulty,
      prompt,
      options,
      answerIndex: format === "mcq" ? answerIndex : null,
      modelAnswer,
    };
    try {
      const saved = await perform(() => saveAdminQuestions({ data: [question] }), "Question added to the bank.");
      if (!saved) return;
      setPrompt("");
      setOptionsText("");
      setModelAnswer("");
    } catch (cause) {
      setQuestionError(cause instanceof Error ? cause.message : "The question could not be saved.");
    }
  };

  const uploadFile = async (file?: File) => {
    if (!file) return;
    setQuestionError("");
    try {
      const imported = parseQuestionFile(await file.text(), file.name);
      await perform(() => saveAdminQuestions({ data: imported }), `${imported.length} questions imported.`);
    } catch (cause) {
      setQuestionError(cause instanceof Error ? cause.message : "The question file could not be imported.");
    }
  };

  const questions = filterCourse === "all"
    ? dashboard.questions
    : dashboard.questions.filter((question) => question.courseSlug === filterCourse);

  return (
    <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Add questions</h2>
            <p className="mt-1 text-sm text-muted-foreground">Enter one question or import a JSON/CSV file.</p>
          </div>
          <FileUp className="h-5 w-5 text-primary" />
        </div>
        <label className="mt-5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm font-semibold hover:bg-slate-100">
          <FileUp className="h-4 w-4" /> Choose .json or .csv file
          <input type="file" accept=".json,.csv,application/json,text/csv" className="sr-only" onChange={(event) => {
            void uploadFile(event.target.files?.[0]);
            event.currentTarget.value = "";
          }} />
        </label>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">CSV columns: courseSlug, format, difficulty, question, options (separated by |), answerIndex, modelAnswer. Maximum 500 questions / 2 MB per upload.</p>
        <form className="mt-6 space-y-4 border-t border-slate-100 pt-5" onSubmit={(event) => void addOne(event)}>
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField label="Course" value={courseSlug} onChange={setCourseSlug} options={courses.map((course) => ({ value: course.slug, label: course.title }))} />
            <SelectField label="Format" value={format} onChange={(value) => setFormat(questionFormats.find((item) => item.value === value)?.value ?? "mcq")} options={questionFormats.map((item) => ({ value: item.value, label: item.label }))} />
            <SelectField label="Difficulty" value={String(difficulty)} onChange={(value) => setDifficulty(difficultyLevels.find((level) => String(level) === value) ?? 1)} options={difficultyLevels.map((level) => ({ value: String(level), label: `Level ${level}` }))} />
          </div>
          <label className="block text-sm font-semibold">Question
            <textarea required minLength={5} maxLength={5000} rows={3} value={prompt} onChange={(event) => setPrompt(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-primary" />
          </label>
          {format === "mcq" ? (
            <>
              <label className="block text-sm font-semibold">Answer options <span className="font-normal text-muted-foreground">(one per line)</span>
                <textarea required rows={4} value={optionsText} onChange={(event) => setOptionsText(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-primary" />
              </label>
              <label className="block text-sm font-semibold">Correct option
                <select value={answerIndex} onChange={(event) => setAnswerIndex(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                  {optionsText.split("\n").map((option, index) => option.trim() && <option key={index} value={index}>{String.fromCharCode(65 + index)} · {option}</option>)}
                </select>
              </label>
            </>
          ) : (
            <label className="block text-sm font-semibold">Model answer / marking guide
              <textarea required minLength={1} rows={4} value={modelAnswer} onChange={(event) => setModelAnswer(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-primary" />
            </label>
          )}
          {questionError && <p role="alert" className="text-sm text-red-700">{questionError}</p>}
          <button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add question
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-display text-lg font-bold">Question bank</h2><p className="mt-1 text-sm text-muted-foreground">{dashboard.questions.length} questions</p></div>
          <select aria-label="Filter by course" value={filterCourse} onChange={(event) => setFilterCourse(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="all">All courses</option>
            {courses.map((course) => <option key={course.slug} value={course.slug}>{course.title}</option>)}
          </select>
        </div>
        <div className="mt-4 max-h-[740px] space-y-3 overflow-y-auto pr-1">
          {questions.map((question) => (
            <article key={question.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-primary">
                    {courses.find((course) => course.slug === question.courseSlug)?.title} · {question.format.toUpperCase()} · Level {question.difficulty}
                  </p>
                  <p className="mt-2 text-sm font-medium">{question.prompt}</p>
                  {question.format === "mcq" ? (
                    <p className="mt-2 text-xs text-muted-foreground">Answer: {question.options[question.answerIndex ?? -1] ?? "Not set"}</p>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{question.modelAnswer}</p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Delete question"
                  onClick={() => {
                    if (window.confirm("Delete this question?")) {
                      void perform(() => deleteAdminQuestion({ data: { questionId: question.id } }), "Question deleted.");
                    }
                  }}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
          {questions.length === 0 && <p className="rounded-xl bg-slate-50 p-5 text-sm text-muted-foreground">No questions in this filter yet.</p>}
        </div>
      </section>
    </div>
  );
}

function AccessManager({
  dashboard,
  busy,
  perform,
}: {
  dashboard: Dashboard;
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="font-display text-lg font-bold">Course pricing and free access</h2>
        <p className="mt-1 text-sm text-muted-foreground">Set every course, format and difficulty to free or paid. Level 1 MCQ starts free.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {dashboard.policies.map((policy) => {
          const course = courses.find((item) => item.slug === policy.courseSlug);
          const format = questionFormats.find((item) => item.value === policy.format)?.label ?? policy.format;
          return (
            <PolicyCard
              key={`${policy.courseSlug}-${policy.format}-${policy.difficulty}`}
              policy={policy}
              title={course?.title ?? policy.courseSlug}
              format={format}
              busy={busy}
              save={(next) => perform(() => updateAccessPolicy({ data: next }), "Access pricing saved.")}
            />
          );
        })}
      </div>
    </section>
  );
}

function PolicyCard({
  policy,
  title,
  format,
  busy,
  save,
}: {
  policy: Dashboard["policies"][number];
  title: string;
  format: string;
  busy: boolean;
  save: (policy: { courseSlug: string; format: QuestionFormat; difficulty: DifficultyLevel; isFree: boolean; priceNaira: number }) => Promise<boolean>;
}) {
  const [price, setPrice] = useState(String(policy.priceNaira));
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{format} · Level {policy.difficulty} · {policy.questionCount} questions</p>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={policy.isFree}
            onChange={(event) => void save({ ...policy, isFree: event.target.checked, priceNaira: Number(price) || 0 })}
            className="h-4 w-4 accent-primary"
          />
          Free
        </label>
        <input aria-label="Price in naira" type="number" min={0} step={100} value={price} onChange={(event) => setPrice(event.target.value)} className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <button
          type="button"
          disabled={busy}
          onClick={() => void save({ ...policy, priceNaira: Number(price), isFree: policy.isFree })}
          className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </div>
  );
}

function PaymentManager({
  dashboard,
  busy,
  perform,
}: {
  dashboard: Dashboard;
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const pending = dashboard.payments.filter((payment) => payment.status === "pending");
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold">Payment requests</h2>
      <p className="mt-1 text-sm text-muted-foreground">Check the WhatsApp receipt before approving a request.</p>
      <div className="mt-5 space-y-3">
        {pending.map((payment) => (
          <article key={payment.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-100 bg-amber-50/40 p-4">
            <div>
              <p className="font-semibold">{payment.email}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {courses.find((course) => course.slug === payment.courseSlug)?.title} · {payment.format.toUpperCase()} · Level {payment.difficulty}
              </p>
              <p className="mt-1 text-sm font-semibold">NGN {payment.amountNaira.toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => void perform(() => reviewPayment({ data: { paymentId: payment.id, status: "approved" } }), "Payment approved; access has been granted.")} className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                <Check className="mr-1 inline h-4 w-4" /> Approve
              </button>
              <button type="button" disabled={busy} onClick={() => void perform(() => reviewPayment({ data: { paymentId: payment.id, status: "rejected" } }), "Payment request rejected.")} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50">
                Reject
              </button>
            </div>
          </article>
        ))}
        {pending.length === 0 && <p className="rounded-xl bg-slate-50 p-5 text-sm text-muted-foreground">No pending payment requests.</p>}
      </div>
      <h3 className="mt-8 font-semibold">Recent history</h3>
      <div className="mt-3 divide-y divide-slate-100">
        {dashboard.payments.filter((payment) => payment.status !== "pending").slice(0, 20).map((payment) => (
          <div key={payment.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span>{payment.email} · {payment.format.toUpperCase()} · Level {payment.difficulty}</span>
            <span className={payment.status === "approved" ? "font-semibold text-emerald-700" : "font-semibold text-slate-500"}>{payment.status}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function StudentManager({
  dashboard,
  busy,
  perform,
}: {
  dashboard: Dashboard;
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const [email, setEmail] = useState("");
  const [courseSlug, setCourseSlug] = useState(courses[0]?.slug ?? "");
  const [format, setFormat] = useState<QuestionFormat>("mcq");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(1);
  return (
    <section className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
      <form className="h-fit rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" onSubmit={(event) => {
        event.preventDefault();
        void perform(() => setStudentAccess({ data: { email, courseSlug, format, difficulty, hasAccess: true } }), `Access granted to ${email}.`);
      }}>
        <h2 className="font-display text-lg font-bold">Grant student access</h2>
        <p className="mt-1 text-sm text-muted-foreground">Enter the registered email and the specific exam entitlement.</p>
        <label className="mt-5 block text-sm font-semibold">Student email
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal" />
        </label>
        <div className="mt-4 grid gap-3">
          <SelectField label="Course" value={courseSlug} onChange={setCourseSlug} options={courses.map((course) => ({ value: course.slug, label: course.title }))} />
          <SelectField label="Format" value={format} onChange={(value) => setFormat(questionFormats.find((item) => item.value === value)?.value ?? "mcq")} options={questionFormats.map((item) => ({ value: item.value, label: item.label }))} />
          <SelectField label="Difficulty" value={String(difficulty)} onChange={(value) => setDifficulty(difficultyLevels.find((level) => String(level) === value) ?? 1)} options={difficultyLevels.map((level) => ({ value: String(level), label: `Level ${level}` }))} />
        </div>
        <button disabled={busy} className="mt-5 w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">Grant access</button>
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">Student accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">Revoke an individual paid entitlement from a student's account.</p>
        <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto">
          {dashboard.students.map((student) => (
            <article key={student.email} className="rounded-xl border border-slate-100 p-4">
              <p className="font-semibold">{student.email}</p>
              {student.access.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {student.access.map((key) => {
                    const [slug, formatValue, levelValue] = key.split(":");
                    return (
                      <div key={key} className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-muted-foreground">{courses.find((course) => course.slug === slug)?.title} · {formatValue?.toUpperCase()} · Level {levelValue}</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void perform(() => setStudentAccess({
                            data: {
                              email: student.email,
                              courseSlug: slug ?? "",
                              format: questionFormats.find((item) => item.value === formatValue)?.value ?? "mcq",
                              difficulty: difficultyLevels.find((level) => String(level) === levelValue) ?? 1,
                              hasAccess: false,
                            },
                          }), "Student access revoked.")}
                          className="text-xs font-semibold text-red-700 disabled:opacity-50"
                        >Revoke</button>
                      </div>
                    );
                  })}
                </div>
              ) : <p className="mt-2 text-xs text-muted-foreground">No individual paid access.</p>}
            </article>
          ))}
          {dashboard.students.length === 0 && <p className="rounded-xl bg-slate-50 p-5 text-sm text-muted-foreground">No student accounts have signed up yet.</p>}
        </div>
      </section>
    </section>
  );
}

function WrittenReviewManager({
  dashboard,
  busy,
  perform,
}: {
  dashboard: Dashboard;
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="font-display text-lg font-bold">Written submissions</h2>
      <p className="mt-1 text-sm text-muted-foreground">Review essay and practical answers, then save an overall score and feedback.</p>
      <div className="mt-5 space-y-4">
        {dashboard.writtenSubmissions.map((submission) => (
          <WrittenSubmissionCard key={submission.id} submission={submission} busy={busy} perform={perform} />
        ))}
        {dashboard.writtenSubmissions.length === 0 && (
          <p className="rounded-xl bg-slate-50 p-5 text-sm text-muted-foreground">No written answers are waiting for review.</p>
        )}
      </div>
    </section>
  );
}

function WrittenSubmissionCard({
  submission,
  busy,
  perform,
}: {
  submission: Dashboard["writtenSubmissions"][number];
  busy: boolean;
  perform: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const [score, setScore] = useState("0");
  const [feedback, setFeedback] = useState("");
  return (
    <article className="rounded-xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold">{submission.email}</p>
        <time className="text-xs text-muted-foreground">{new Date(submission.submittedAt).toLocaleString()}</time>
      </div>
      <div className="mt-4 space-y-4">
        {submission.responses.map((response, index) => (
          <div key={`${submission.id}-${index}`} className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{response.format}</p>
            <p className="mt-2 text-sm font-semibold">{response.prompt}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm">{typeof response.answer === "string" ? response.answer : response.answer ?? "No answer provided"}</p>
            {response.modelAnswer && <p className="mt-3 border-t border-slate-200 pt-3 text-xs text-muted-foreground"><strong>Marking guide:</strong> {response.modelAnswer}</p>}
          </div>
        ))}
      </div>
      <form className="mt-4 grid gap-3 sm:grid-cols-[150px_1fr_auto]" onSubmit={(event) => {
        event.preventDefault();
        void perform(() => reviewWrittenSubmission({
          data: { submissionId: submission.id, score: Number(score), feedback },
        }), "Written submission reviewed.");
      }}>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Score (0-100)
          <input required type="number" min={0} max={100} value={score} onChange={(event) => setScore(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900" />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Feedback
          <input maxLength={5000} value={feedback} onChange={(event) => setFeedback(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900" />
        </label>
        <button disabled={busy} className="self-end rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save review</button>
      </form>
    </article>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">{label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium normal-case tracking-normal text-slate-900">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
