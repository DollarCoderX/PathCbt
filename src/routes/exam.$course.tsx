import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock, Flag } from "lucide-react";
import { difficultyLevels, getCourse, questionFormats, type DifficultyLevel, type QuestionFormat } from "@/lib/courses";

function isQuestionFormat(value: unknown): value is QuestionFormat {
  return questionFormats.some((format) => format.value === value);
}

function isDifficultyLevel(value: unknown): value is DifficultyLevel {
  return difficultyLevels.some((level) => level === value);
}

export const Route = createFileRoute("/exam/$course")({
  validateSearch: (search: Record<string, unknown>) => {
    const parsedDifficulty = Number(search["difficulty"]);
    return {
      format: isQuestionFormat(search["format"]) ? search["format"] : "mcq",
      difficulty: isDifficultyLevel(parsedDifficulty) ? parsedDifficulty : 1,
    };
  },
  loader: ({ params }) => {
    const course = getCourse(params.course);
    if (!course) throw notFound();
    return { course };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.course.title} CBT — PathCBT` : "Exam — PathCBT" },
      { name: "description", content: loaderData ? `Timed MCQ exam for ${loaderData.course.title}.` : "Timed CBT exam." },
      { property: "og:title", content: loaderData ? `${loaderData.course.title} CBT` : "PathCBT Exam" },
      { property: "og:description", content: loaderData ? `University examination for ${loaderData.course.title}.` : "University computer-based examination." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Exam,
});

const ease = [0.22, 1, 0.36, 1] as const;
const letters = ["A", "B", "C", "D"];

export function shouldTerminateExamOnVisibility(
  stage: "intro" | "exam" | "done",
  isHidden: boolean,
  isSubmitted: boolean,
) {
  return stage === "exam" && !isSubmitted && isHidden;
}

function Exam() {
  const { course } = Route.useLoaderData();
  const { format, difficulty } = Route.useSearch();
  const formatLabel = questionFormats.find((item) => item.value === format)?.label ?? "MCQ";
  const total = course.minutes * 60;
  const [stage, setStage] = useState<"intro" | "exam" | "done">("intro");
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<(number | null)[]>(() => course.questions.map(() => null));
  const [flags, setFlags] = useState<boolean[]>(() => course.questions.map(() => false));
  const [left, setLeft] = useState(total);
  const [confirm, setConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [integrityFailed, setIntegrityFailed] = useState(false);

  useEffect(() => {
    if (stage !== "exam") return;
    const t = setInterval(() => setLeft((s) => {
      if (s <= 1) { setStage("done"); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "exam" || confirm) return;

    const handleVisibilityChange = () => {
      if (shouldTerminateExamOnVisibility(stage, document.hidden, confirm)) {
        setIntegrityFailed(true);
        setStage("done");
      }
    };

    const handleBlur = () => {
      if (shouldTerminateExamOnVisibility(stage, true, confirm)) {
        setIntegrityFailed(true);
        setStage("done");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [confirm, stage]);

  useEffect(() => {
    if (stage !== "exam" || confirm) return;
    const k = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const n = "abcd".indexOf(key);
      if (n >= 0) setAnswers((a) => a.map((v, j) => (j === idx ? n : v)));
      if (e.key === "ArrowRight" && idx < course.questions.length - 1) go(idx + 1);
      if (e.key === "ArrowLeft" && idx > 0) go(idx - 1);
      if (key === "f") setFlags((f) => f.map((v, i) => (i === idx ? !v : v)));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const score = useMemo(() => answers.filter((a, i) => a === course.questions[i]?.answer).length, [answers, course]);
  const go = (n: number) => { setDir(n > idx ? 1 : -1); setIdx(n); };
  const q = course.questions[idx];
  if (!q) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = left / total;
  const answered = answers.filter((a) => a !== null).length;


  if (format !== "mcq") {
    return (
      <div className="min-h-screen px-4 py-6 md:px-8">
        <div className="mx-auto max-w-2xl">
          <header className="glass mb-6 flex items-center justify-between rounded-full px-3 py-2">
            <Link to="/" hash="courses" className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> Courses
            </Link>
            <span className="px-3 text-center text-sm font-semibold">{course.title}</span>
          </header>
          <div className="glass rounded-[2rem] p-8 text-center">
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent-foreground">{formatLabel} · Level {difficulty}</span>
            <h1 className="mt-5 font-display text-3xl font-bold">{formatLabel} exams are coming soon</h1>
            <p className="mt-3 text-muted-foreground">This course format is not available yet. Choose MCQ to practise with the current sample question bank.</p>
            <Link
              to="/exam/$course"
              params={{ course: course.slug }}
              search={{ format: "mcq", difficulty }}
              className="mt-6 inline-flex rounded-full bg-gradient-primary px-6 py-3 font-semibold text-primary-foreground shadow-glow"
            >
              Open MCQ · Level {difficulty}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 md:px-8">
      <div className="mx-auto max-w-5xl">
        <motion.header initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ease, duration: 0.6 }} className="glass mb-6 flex items-center justify-between rounded-full px-3 py-2">
          <Link to="/" className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Courses
          </Link>
          <div className="text-center"><div className="font-display text-sm font-semibold">{course.title}</div></div>
          {stage === "exam" ? (
            <motion.div
              animate={left < 60 ? { scale: [1, 1.08, 1] } : {}}
              transition={{ repeat: Infinity, duration: 1 }}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 font-display text-sm font-semibold tabular-nums ${left < 60 ? "bg-destructive text-destructive-foreground" : "bg-card shadow-soft"}`}
            >
              <Clock className="h-4 w-4" /> {mm}:{ss}
            </motion.div>
          ) : <div className="w-24" />}
        </motion.header>

        {stage === "exam" && (
          <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-secondary">
            <motion.div className="h-full rounded-full bg-gradient-primary" animate={{ width: `${pct * 100}%` }} transition={{ ease: "linear", duration: 1 }} />
          </div>
        )}

        <AnimatePresence mode="wait">
          {stage === "intro" && (
            <motion.div key="intro" initial={{ opacity: 0, scale: 0.95, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -30 }} transition={{ ease, duration: 0.6 }} className="glass mx-auto max-w-lg rounded-[2rem] p-8 text-center">
              <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", delay: 0.2 }} className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[1.75rem] bg-gradient-primary font-display text-xl font-bold text-primary-foreground shadow-glow">
                L{difficulty}
              </motion.div>
              <h1 className="font-display text-3xl font-bold">{course.title}</h1>
              <p className="mt-1 text-muted-foreground">{formatLabel} · Level {difficulty}</p>
              <p className="mt-3 text-xs text-muted-foreground">Sample MCQ questions are currently shared across levels while difficulty-specific banks are prepared.</p>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[["Questions", course.questions.length], ["Minutes", course.minutes], ["Pass", "50%"]].map(([k, v], i) => (
                  <motion.div key={k} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }} className="rounded-2xl bg-secondary p-4">
                    <div className="font-display text-xl font-bold">{v}</div>
                    <div className="text-xs text-muted-foreground">{k}</div>
                  </motion.div>
                ))}
              </div>
              <ul className="mt-6 space-y-2 text-left text-sm text-muted-foreground">
                <li>• The timer starts as soon as you begin and cannot be paused.</li>
                <li>• You can flag questions and come back.</li>
                <li>• The exam submits itself when time runs out. You have one attempt only.</li>
              </ul>
              <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => {
                setStage("exam");
                setIsLoading(true);
                window.setTimeout(() => setIsLoading(false), 500);
              }} className="mt-6 w-full rounded-full bg-gradient-primary py-4 font-semibold text-primary-foreground shadow-glow">
                {isLoading ? "Loading exam..." : "Start exam"}
              </motion.button>
            </motion.div>
          )}

          {isLoading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass mx-auto max-w-3xl rounded-[2rem] p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="skeleton h-4 w-28 rounded-full" />
                <div className="skeleton h-8 w-20 rounded-full" />
              </div>
              <div className="skeleton mb-6 h-8 w-2/3 rounded-full" />
              <div className="space-y-3">
                <div className="skeleton h-12 w-full rounded-2xl" />
                <div className="skeleton h-12 w-full rounded-2xl" />
                <div className="skeleton h-12 w-full rounded-2xl" />
                <div className="skeleton h-12 w-full rounded-2xl" />
              </div>
            </motion.div>
          )}

          {stage === "exam" && !isLoading && (
            <motion.div key="exam" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-6 lg:grid-cols-[1fr_260px]">
              <div className="glass relative min-h-[460px] overflow-hidden rounded-[2rem] p-5 sm:p-6 md:p-10">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div
                    key={idx}
                    custom={dir}
                    initial={{ x: dir * 80, opacity: 0, filter: "blur(8px)" }}
                    animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
                    exit={{ x: dir * -80, opacity: 0, filter: "blur(8px)" }}
                    transition={{ ease, duration: 0.45 }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-widest text-primary">Question {idx + 1} / {course.questions.length}</span>
                      <motion.button
                        whileTap={{ scale: 0.8, rotate: -15 }}
                        onClick={() => setFlags((f) => f.map((v, i) => (i === idx ? !v : v)))}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${flags[idx] ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}
                      >
                        <Flag className="h-3.5 w-3.5" /> {flags[idx] ? "Flagged" : "Flag"}
                      </motion.button>
                    </div>
                    <h2 className="mt-5 font-display text-xl font-semibold leading-snug md:text-2xl">{q.q}</h2>
                    <div className="mt-8 space-y-3">
                      {q.options.map((o, i) => {
                        const sel = answers[idx] === i;
                        return (
                          <motion.button
                            key={i}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + i * 0.06 }}
                            whileHover={{ x: 6 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setAnswers((a) => a.map((v, j) => (j === idx ? i : v)))}
                            className={`relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-4 text-left text-sm font-medium transition-colors ${sel ? "border-primary bg-accent" : "border-border bg-card hover:border-primary/40"}`}
                          >
                            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-xs font-bold transition-colors ${sel ? "bg-gradient-primary text-primary-foreground" : "bg-secondary"}`}>{letters[i]}</span>
                            {o}
                            <AnimatePresence>
                              {sel && (
                                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground">
                                  <Check className="h-3.5 w-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>
                <div className="mt-8 flex justify-between">
                  <button disabled={idx === 0} onClick={() => go(idx - 1)} className="flex items-center gap-2 rounded-full bg-secondary px-5 py-3 text-sm font-semibold transition-opacity disabled:opacity-40">
                    <ArrowLeft className="h-4 w-4" /> Prev
                  </button>
                  {idx < course.questions.length - 1 ? (
                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => go(idx + 1)} className="flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background">
                      Next <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  ) : (
                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => setConfirm(true)} className="rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow">
                      Submit
                    </motion.button>
                  )}
                </div>
              </div>

              <aside className="glass order-first h-fit rounded-[2rem] p-5 lg:order-none lg:p-6">
                <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Question map</div>
                <div className="mt-4 grid grid-cols-5 gap-2">
                  {course.questions.map((_, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => go(i)}
                      className={`relative aspect-square rounded-xl text-sm font-bold transition-colors ${i === idx ? "bg-foreground text-background" : answers[i] !== null ? "bg-gradient-primary text-primary-foreground" : "bg-secondary"}`}
                    >
                      {i + 1}
                      {flags[i] && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-card bg-destructive" />}
                    </motion.button>
                  ))}
                </div>
                <div className="mt-6 text-sm text-muted-foreground">
                  Answered <span className="font-semibold text-foreground">{answered}</span> of {course.questions.length}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                  <motion.div className="h-full bg-success" animate={{ width: `${(answered / course.questions.length) * 100}%` }} transition={{ type: "spring", stiffness: 120 }} />
                </div>
                <div className="mt-5 hidden flex-wrap gap-1.5 text-[10px] text-muted-foreground lg:flex">
                  {["A–D answer", "← → move", "F flag"].map((h) => <span key={h} className="rounded-md bg-secondary px-2 py-1 font-semibold">{h}</span>)}
                </div>
                <button onClick={() => setConfirm(true)} className="mt-6 hidden w-full lg:block rounded-full border border-primary py-3 text-sm font-semibold text-primary transition-colors hover:bg-accent">
                  Submit test
                </button>
              </aside>
            </motion.div>
          )}

          {stage === "done" && <Results key="done" score={score} answers={answers} integrityFailed={integrityFailed} />}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-foreground/30 p-6 backdrop-blur-sm" onClick={() => setConfirm(false)}>
            <motion.div initial={{ scale: 0.8, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, y: 40 }} transition={{ type: "spring", stiffness: 300, damping: 25 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-xs overflow-hidden rounded-3xl bg-card text-center shadow-soft">
              <div className="p-6">
                <h3 className="font-semibold">Submit test?</h3>
                <p className="mt-1 text-sm text-muted-foreground">You answered {answered} of {course.questions.length} questions.</p>
              </div>
              <div className="grid grid-cols-2 border-t">
                <button onClick={() => setConfirm(false)} className="border-r py-3.5 text-sm text-primary">Cancel</button>
                <button onClick={() => { setConfirm(false); setStage("done"); }} className="py-3.5 text-sm font-semibold text-primary">Submit</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Results({ score, answers, integrityFailed = false }: { score: number; answers: (number | null)[]; integrityFailed?: boolean }) {
  const { course } = Route.useLoaderData();
  const n = course.questions.length;
  const pct = Math.round((score / n) * 100);
  const pass = !integrityFailed && pct >= 50;
  const r = 70, c = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let v = 0;
    const t = setInterval(() => { v += 1; setShown(Math.min(v, pct)); if (v >= pct) clearInterval(t); }, 15);
    return () => clearInterval(t);
  }, [pct]);

  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ease, duration: 0.6 }} className="space-y-6">
      <div className="glass relative overflow-hidden rounded-[2rem] p-8 text-center">
        <div className="relative mx-auto h-44 w-44">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
            <circle cx="80" cy="80" r={r} strokeWidth="12" className="fill-none stroke-secondary" />
            <motion.circle cx="80" cy="80" r={r} strokeWidth="12" strokeLinecap="round" className={`fill-none ${pass ? "stroke-success" : "stroke-destructive"}`} strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * pct) / 100 }} transition={{ duration: 1.5, ease }} />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="font-display text-4xl font-bold tabular-nums">{shown}%</div>
          </div>
        </div>
        <motion.h2 initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 1.2 }} className="mt-6 font-display text-2xl font-bold">
          {integrityFailed ? "Exam terminated" : "Exam submitted ✓"}
        </motion.h2>
        <p className="mt-1 text-muted-foreground">{course.title} · Level {Route.useSearch().difficulty}</p>
        <p className="text-sm text-muted-foreground">
          {integrityFailed
            ? "You switched away from the tab, so the test was ended and marked as a fail."
            : `${score} of ${n} correct · ${pass ? "Pass" : "Fail"}`}
        </p>
        <div className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-2">
          {[["Correct", score], ["Wrong", n - score - answers.filter((a) => a === null).length], ["Skipped", answers.filter((a) => a === null).length]].map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 + i * 0.1 }} className="rounded-2xl bg-secondary p-3">
              <div className="font-display text-lg font-bold">{v}</div><div className="text-[11px] text-muted-foreground">{k}</div>
            </motion.div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
<Link to="/" className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold">Back to portal</Link>
        </div>
      </div>

    </motion.div>
  );
}
