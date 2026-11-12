import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, LockKeyhole, Send } from "lucide-react";
import { difficultyLevels, getCourse, questionFormats, type DifficultyLevel, type QuestionFormat } from "@/lib/courses";
import { getPortalSnapshot, startStudentExam, submitStudentExam } from "@/lib/portal-server";

export const Route = createFileRoute("/exam/$course")({
  validateSearch: (search: Record<string, unknown>) => {
    const format = questionFormats.find((item) => item.value === search["format"])?.value ?? "mcq";
    const parsedLevel = Number(search["difficulty"]);
    const difficulty = difficultyLevels.find((level) => level === parsedLevel) ?? 1;
    return { format, difficulty };
  },
  loaderDeps: ({ search }) => ({ format: search.format, difficulty: search.difficulty }),
  loader: async ({ params, deps }) => {
    const course = getCourse(params.course);
    if (!course) throw notFound();
    const portal = await getPortalSnapshot();
    const access = portal.options.find((item) =>
      item.courseSlug === course.slug && item.format === deps.format && item.difficulty === deps.difficulty,
    );
    return { course, user: portal.user, access };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.course.title} — PathCBT` : "Exam — PathCBT" },
      { name: "description", content: loaderData ? `Practice ${loaderData.course.title} on PathCBT.` : "PathCBT exam." },
    ],
  }),
  component: ExamPage,
});

const ease = [0.22, 1, 0.36, 1] as const;

export function shouldTerminateExamOnVisibility(
  stage: "intro" | "exam" | "done",
  isHidden: boolean,
  isSubmitted: boolean,
) {
  return stage === "exam" && !isSubmitted && isHidden;
}

type ReadyExam = Extract<Awaited<ReturnType<typeof startStudentExam>>, { kind: "ready" }>;
type ExamResult = Awaited<ReturnType<typeof submitStudentExam>>;

function ExamPage() {
  const { course, user, access } = Route.useLoaderData();
  const { format, difficulty } = Route.useSearch();
  const [exam, setExam] = useState<ReadyExam | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | string | null>>({});
  const [stage, setStage] = useState<"intro" | "exam" | "done">("intro");
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [integrityFailed, setIntegrityFailed] = useState(false);
  const [error, setError] = useState("");

  const formatLabel = questionFormats.find((item) => item.value === format)?.label ?? "MCQ";
  const question = exam?.questions[index];
  const answeredCount = exam?.questions.filter((item) => answers[item.id] !== null && answers[item.id] !== undefined && answers[item.id] !== "").length ?? 0;

  const submit = async (failed = false) => {
    if (!exam || busy) return;
    setBusy(true);
    setError("");
    try {
      const submitted = await submitStudentExam({
        data: {
          examId: exam.examId,
          answers: exam.questions.map((item) => ({
            questionId: item.id,
            answer: answers[item.id] ?? null,
          })),
        },
      });
      setIntegrityFailed(failed);
      setResult(submitted);
      setStage("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The exam could not be submitted.");
    } finally {
      setBusy(false);
    }
  };
  const submitRef = useRef(submit);
  submitRef.current = submit;

  useEffect(() => {
    if (stage !== "exam" || !exam) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((remaining) => {
        return Math.max(remaining - 1, 0);
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, exam]);

  useEffect(() => {
    if (stage === "exam" && secondsLeft === 0) void submitRef.current();
  }, [stage, secondsLeft]);

  useEffect(() => {
    if (stage !== "exam") return;
    const endOnBlur = () => {
      if (shouldTerminateExamOnVisibility(stage, true, busy)) {
        void submitRef.current(true);
      }
    };
    document.addEventListener("visibilitychange", endOnBlur);
    window.addEventListener("blur", endOnBlur);
    return () => {
      document.removeEventListener("visibilitychange", endOnBlur);
      window.removeEventListener("blur", endOnBlur);
    };
  }, [stage, busy]);

  const begin = async () => {
    setBusy(true);
    setError("");
    try {
      const started = await startStudentExam({
        data: { courseSlug: course.slug, format, difficulty },
      });
      if (started.kind !== "ready") {
        setError(started.kind === "locked" ? "This exam requires paid access." : "No questions have been added to this exam yet.");
        return;
      }
      setExam(started);
      setSecondsLeft(started.minutes * 60);
      setAnswers(Object.fromEntries(started.questions.map((item) => [item.id, null])));
      setStage("exam");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The exam could not be started.");
    } finally {
      setBusy(false);
    }
  };

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <Link to="/account" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950">
            <ArrowLeft className="h-4 w-4" /> My access
          </Link>
          <div className="text-right">
            <p className="font-semibold">{course.title}</p>
            <p className="text-xs text-muted-foreground">{formatLabel} · Level {difficulty}</p>
          </div>
          {stage === "exam" ? <span className="rounded-full bg-slate-100 px-3 py-1.5 font-mono text-sm font-bold"><Clock className="mr-1 inline h-4 w-4" />{minutes}:{seconds}</span> : <span className="w-16" />}
        </header>

        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

        {stage === "intro" && (
          <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-soft sm:p-10">
            {!user || !access?.hasAccess ? (
              <>
                <LockKeyhole className="mx-auto h-8 w-8 text-primary" />
                <h1 className="mt-4 font-display text-2xl font-bold">{user ? "Paid access required" : "Sign in to begin"}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {user ? `This ${formatLabel} · Level ${difficulty} exam is paid.` : "Sign in or create a student account to see your free and approved exams."}
                </p>
                <Link to="/account" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white">
                  {user ? "View access options" : "Student sign in"}
                </Link>
              </>
            ) : access.questionCount === 0 ? (
              <>
                <h1 className="font-display text-2xl font-bold">Questions are being prepared</h1>
                <p className="mt-2 text-sm text-muted-foreground">Your access is ready, but this exam bank does not contain questions yet.</p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{formatLabel} · Level {difficulty}</p>
                <h1 className="mt-3 font-display text-3xl font-bold">{course.title}</h1>
                <div className="mt-7 grid grid-cols-3 gap-3">
                  {[["Questions", access.questionCount], ["Minutes", course.minutes], ["Pass mark", "50%"]].map(([label, value]) => (
                    <div key={label} className="rounded-2xl bg-slate-50 p-4">
                      <p className="font-display text-xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-left text-sm leading-6 text-muted-foreground">The timer cannot be paused. Leaving this tab during the exam submits your answers.</p>
                <button disabled={busy} onClick={() => void begin()} className="mt-6 w-full rounded-full bg-slate-950 px-5 py-3.5 font-semibold text-white disabled:opacity-60">
                  {busy ? "Loading exam…" : "Start exam"}
                </button>
              </>
            )}
          </section>
        )}

        {stage === "exam" && exam && question && (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Question {index + 1} of {exam.questions.length}</p>
              <p className="text-sm text-muted-foreground">Answered {answeredCount} / {exam.questions.length}</p>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((index + 1) / exam.questions.length) * 100}%` }} />
            </div>
            <h1 className="mt-7 font-display text-xl font-bold leading-relaxed">{question.prompt}</h1>
            {format === "mcq" ? (
              <div className="mt-6 space-y-3">
                {question.options.map((option, optionIndex) => {
                  const selected = answers[question.id] === optionIndex;
                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      onClick={() => setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }))}
                      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm ${selected ? "border-primary bg-primary/5" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${selected ? "bg-primary text-white" : "bg-slate-100"}`}>{String.fromCharCode(65 + optionIndex)}</span>
                      {option}
                    </button>
                  );
                })}
              </div>
            ) : (
              <label className="mt-6 block text-sm font-semibold">Your answer
                <textarea
                  rows={9}
                  maxLength={10000}
                  value={typeof answers[question.id] === "string" ? String(answers[question.id]) : ""}
                  onChange={(event) => setAnswers((previous) => ({ ...previous, [question.id]: event.target.value }))}
                  className="mt-2 w-full rounded-xl border border-slate-200 p-4 font-normal outline-none focus:border-primary"
                />
              </label>
            )}
            <div className="mt-7 flex flex-wrap justify-between gap-3">
              <button disabled={index === 0} onClick={() => setIndex((previous) => Math.max(0, previous - 1))} className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold disabled:opacity-40">Previous</button>
              {index < exam.questions.length - 1 ? (
                <button onClick={() => setIndex((previous) => Math.min(exam.questions.length - 1, previous + 1))} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white">Next <ArrowRight className="h-4 w-4" /></button>
              ) : (
                <button disabled={busy} onClick={() => void submit()} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Send className="h-4 w-4" /> Submit exam</button>
              )}
            </div>
          </section>
        )}

        {stage === "done" && result && (
          <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Exam result</p>
            <h1 className="mt-3 font-display text-3xl font-bold">{integrityFailed ? "Exam submitted" : "Thank you"}</h1>
            {result.autoGradable > 0 && <p className="mt-3 text-lg font-semibold">{result.correct} / {result.autoGradable} MCQs correct</p>}
            {result.needsReview > 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{result.needsReview} written response{result.needsReview === 1 ? "" : "s"} sent for manual review.</p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Your answers have been submitted securely.</p>
            )}
            <Link to="/account" className="mt-6 inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white">Back to my access</Link>
          </section>
        )}
      </div>
    </main>
  );
}
