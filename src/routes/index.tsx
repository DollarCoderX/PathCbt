import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useState } from "react";
import { ArrowRight, Clock, ListChecks, Sparkles, ShieldCheck, Timer, BarChart3 } from "lucide-react";
import { CloudScene } from "@/components/cloud-scene";
import { courses, difficultyLevels, questionFormats, type DifficultyLevel, type QuestionFormat } from "@/lib/courses";
import { BrandSeal, CursorGlow, Stats, Steps } from "@/components/landing-sections";
import { Menu, X } from "lucide-react";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const seen = sessionStorage.getItem("pathcbt-intro-complete");
      if (!seen) {
        throw redirect({ to: "/intro" });
      }
    }
  },
  head: () => ({
    meta: [
      { title: "PathCBT — Pathology CBT" },
      { name: "description", content: "Practice Cellular and General Pathology or Systemic Pathology with MCQ, Essay and Practical formats across three difficulty levels." },
      { property: "og:title", content: "PathCBT — Pathology Computer Based Tests" },
      { property: "og:description", content: "MCQ, essay and practical pathology exams with three difficulty levels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const ease = [0.22, 1, 0.36, 1] as const;

function Index() {
  const [menu, setMenu] = useState(false);
  const [format, setFormat] = useState<QuestionFormat>("mcq");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(1);
  const { scrollY } = useScroll();
  const heroFade = useTransform(scrollY, [0, 400], [1, 0.2]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(145,164,255,0.14),_transparent_32%),linear-gradient(180deg,#edf4ff_0%,#f3f7ff_30%,#f7f9ff_100%)]">
      <CursorGlow />
      {/* HERO */}
      <section className="relative min-h-[min(760px,88svh)] overflow-hidden bg-transparent backdrop-blur-[2px]">
        <CloudScene />

        <motion.nav
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease, delay: 0.2 }}
          className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-4 md:py-6"
        >
          <div className="flex items-center gap-2 font-display text-sm font-semibold text-primary-foreground">
            <BrandSeal compact />
          </div>

          <div className="glass hidden gap-1 rounded-full p-1 text-xs font-semibold md:flex">
            {['Home', 'Courses', 'How it works'].map((n, i) => (
              <a
                key={n}
                href={i === 1 ? '#courses' : i === 2 ? '#how' : '#'}
                className={`rounded-full px-5 py-2 transition-colors ${i === 0 ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {n}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
              className="glass inline-flex h-10 w-10 items-center justify-center rounded-full md:hidden"
            >
              {menu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <Link to="/account" className="glass hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold md:flex">
              Student sign in
            </Link>
          </div>
        </motion.nav>
        <AnimatePresence>
          {menu && (
            <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }} className="glass absolute inset-x-6 top-20 z-20 rounded-3xl p-3 md:hidden">
              {[["Courses", "#courses"], ["How it works", "#how"]].map(([n, h], i) => (
                <motion.a key={n} href={h} onClick={() => setMenu(false)} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="block rounded-2xl px-4 py-3 font-semibold hover:bg-card">{n}</motion.a>
              ))}
              <Link to="/account" onClick={() => setMenu(false)} className="block rounded-2xl px-4 py-3 font-semibold hover:bg-card">Student sign in</Link>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div style={{ opacity: heroFade }} className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 pt-8 text-center md:pt-10">
        

          <h1 className="mt-8 font-display text-[4rem] font-bold leading-[0.95] tracking-[-0.06em] text-foreground sm:text-[5.2rem] md:text-[7.2rem]">
            {"Pathology CBT".split(" ").map((w, i) => (
              <motion.span
                key={i}
                className="mr-[0.22em] inline-block"
                initial={{ y: 40, opacity: 0, filter: "blur(8px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease, delay: 0.5 + i * 0.08 }}
              >
                {w}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
            className="mt-6 max-w-3xl text-sm text-muted-foreground sm:text-base md:text-lg"
          >
            Focused practice for Cellular and General Pathology and Systemic Pathology, with MCQ, essay and practical questions across three difficulty levels.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.7 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <motion.a
              href="#courses"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="group flex items-center gap-3 rounded-full bg-gradient-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow"
            >
              Start exam
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </motion.a>

            <a href="#how" className="rounded-full border border-border/70 bg-card/70 px-5 py-3 text-sm font-semibold text-foreground shadow-soft">How it works</a>
          </motion.div>
        </motion.div>

      </section>

      <div className="portal-content bg-transparent">
      <CloudScene lower />
      <div className="bg-transparent backdrop-blur-sm">
        <Stats />
      </div>
      <section id="how" className="relative bg-transparent py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-4">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease }} className="md:col-span-1">
            <h2 className="font-display text-3xl font-bold leading-tight">
              Why take it <span className="text-muted-foreground">here?</span>
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">Built to feel exactly like the real exam hall — minus the stress.</p>
          </motion.div>
          {[
            { I: Timer, t: "Real timer", d: "Auto-submits when the clock hits zero." },
            { I: ListChecks, t: "Question map", d: "Jump, flag and review any question." },
            { I: BarChart3, t: "Clear feedback", d: "MCQs are scored automatically; written work is reviewed." },
          ].map(({ I, t, d }, i) => (
            <motion.div
              key={t}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease, delay: i * 0.12 }}
              className="rounded-[1.75rem] border border-border/70 bg-card/60 p-5 text-center shadow-soft backdrop-blur-sm"
            >
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-primary text-primary-foreground shadow-glow"
              >
                <I className="h-7 w-7" />
              </motion.div>
              <h3 className="font-display text-base font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <Steps />

      <section id="downloads" className="mx-auto max-w-6xl px-6 py-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease }} className="glass rounded-[2rem] p-8 md:p-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Download</p>
              <h2 className="mt-2 font-display text-3xl font-bold md:text-5xl">Study anywhere.</h2>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Access your revision packs and practice tests across the devices students already use most.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { name: "Android", tag: "Coming soon", accent: "bg-success/10 text-success" },
              { name: "iOS", tag: "Coming soon", accent: "bg-primary/10 text-primary" },
              { name: "Windows 10+", tag: "Desktop app", accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400", download: "/downloads/PathCBT-Windows-Setup.exe" },
            ].map(({ name, tag, accent, download }) => (
              <div key={name} className="rounded-[1.5rem] border border-border bg-card/70 p-5">
                <div className="flex items-center justify-between">
                  <div className="font-display text-xl font-bold">{name}</div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${accent}`}>{tag}</span>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Optimised for mobile and desktop revision, with a native experience built for exam prep.
                </p>
                {download && (
                  <a href={download} download className="mt-4 inline-flex items-center rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background">
                    Download EXE
                  </a>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-6 pb-10 pt-4">
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-border/70 bg-white/75 p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Access</p>
            <h2 className="mt-2 font-display text-2xl font-bold">Free practice and paid exam packs</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">See current prices, request paid access and manage your exams from your student account.</p>
          </div>
          <Link to="/account" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background">
            View access <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* COURSES */}
      <section id="courses" className="relative mx-auto max-w-6xl px-6 pb-28 pt-8">
        <div className="mb-10 flex flex-col items-center gap-6 text-center">
          <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="font-display text-3xl font-bold md:text-5xl">
            Choose your course
          </motion.h2>
          <div className="grid w-full max-w-3xl gap-6 text-left sm:grid-cols-2">
            <div>
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Question format</p>
              <div className="flex flex-wrap justify-center gap-2">
                {questionFormats.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={format === option.value}
                    onClick={() => setFormat(option.value)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${format === option.value ? "border-foreground bg-foreground text-background" : "border-border bg-card/60 text-foreground"}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Difficulty level</p>
              <div className="flex justify-center gap-2">
                {difficultyLevels.map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={difficulty === level}
                    onClick={() => setDifficulty(level)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${difficulty === level ? "border-foreground bg-foreground text-background" : "border-border bg-card/60 text-foreground"}`}
                  >
                    Level {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="max-w-2xl text-xs text-muted-foreground">Availability and pricing are shown after you sign in. The administrator manages question banks and access.</p>
        </div>

        <motion.div layout className="grid gap-5 sm:grid-cols-2">
          {courses.map((c, i) => (
            <motion.div
              key={c.slug}
              layout
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
            >
              <Link
                to="/exam/$course"
                params={{ course: c.slug }}
                search={{ format, difficulty }}
                className="glass group relative block overflow-hidden rounded-lg p-6"
              >
                <span className="rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">{format === "mcq" ? "MCQ" : format} · Level {difficulty}</span>
                <h3 className="mt-5 font-display text-2xl font-bold">{c.title}</h3>
                <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{c.minutes} min</span>
                  <span>{format === "mcq" && difficulty === 1 ? `${c.questionCount} Qs` : "Check availability"}</span>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-foreground text-background transition-transform group-hover:rotate-[-45deg]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <footer className="flex items-center justify-center gap-2 pb-10 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4" /> Secure university CBT portal
      </footer>
      </div>
    </div>
  );
}
