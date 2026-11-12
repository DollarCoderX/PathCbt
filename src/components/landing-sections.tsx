import { animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Clock, Keyboard, MousePointerClick, Trophy, Check } from "lucide-react";
import sealImage from "@/assets/pathcbt-seal.jpeg";
import { CloudScene } from "@/components/cloud-scene";
import { courses } from "@/lib/courses";

const ease = [0.22, 1, 0.36, 1] as const;

export function WelcomeScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const t = window.setTimeout(() => {
      setVisible(false);
      document.body.style.overflow = previousOverflow;
    }, 5000);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(180,198,255,0.38),_transparent_38%),rgba(255,255,255,0.96)]"
    >
      <div aria-hidden="true" className="absolute inset-0">
        <CloudScene />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.82),_transparent_60%)]" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.7, ease }}
        className="relative z-10 flex h-full flex-col items-center justify-center text-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease }}
          className="mb-5"
        >
          <BrandSeal compact />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="font-display text-3xl font-bold tracking-tight text-slate-900 drop-shadow-[0_6px_18px_rgba(255,255,255,0.35)] md:text-5xl"
        >
          Pathology CBT
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mt-7 w-[220px] max-w-[70vw]"
        >
          <div className="mb-3 h-3 w-full animate-pulse rounded-full bg-slate-700/65" />
          <div className="mb-3 h-3 w-4/5 animate-pulse rounded-full bg-slate-700/55" />
          <div className="h-3 w-3/5 animate-pulse rounded-full bg-slate-700/45" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function BrandSeal({ compact = false }: { compact?: boolean }) {
  return (
    <motion.div
      whileHover={{ scale: 1.01, rotate: 0.3 }}
      transition={{ type: "spring", stiffness: 180, damping: 18 }}
      className={`relative mx-auto ${compact ? "h-16 w-16 md:h-20 md:w-20" : "h-[220px] w-[220px] md:h-[360px] md:w-[360px]"}`}
    >
      <img
        src={sealImage}
        alt="School of Anatomical Pathology logo"
        className="h-full w-full rounded-full object-contain bg-transparent drop-shadow-[0_18px_40px_rgba(19,36,96,0.22)]"
      />
    </motion.div>
  );
}

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const v = useMotionValue(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(v, to, { duration: 2, ease, onUpdate: (x) => setN(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, v]);
  return <span ref={ref}>{n}{suffix}</span>;
}

export function Stats() {
  const total = courses.reduce((s, course) => s + course.questionCount, 0);
  const stats = [
    { v: courses.length, s: "", l: "Courses" },
    { v: total, s: "+", l: "Exam questions" },
    { v: 3, s: "", l: "Difficulty levels" },
    { v: 100, s: "%", l: "Instant feedback" },
  ];
  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((st, i) => (
          <motion.div
            key={st.l}
            initial={{ opacity: 0, y: 30, rotateX: 40 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease, delay: i * 0.1 }}
            whileHover={{ y: -3 }}
            className="border-b border-border p-6 text-center"
          >
            <div className="font-display text-3xl font-bold text-primary md:text-4xl"><Counter to={st.v} suffix={st.s} /></div>
            <div className="mt-1 text-xs font-medium text-muted-foreground md:text-sm">{st.l}</div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const demoQ = { q: "Programmed cell death is called:", o: ["Necrosis", "Apoptosis", "Autolysis", "Atrophy"] };

function PhoneDemo() {
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => {
    const seq = [null, 0, 2, 1];
    let i = 0;
    const t = setInterval(() => { i = (i + 1) % seq.length; setSel(seq[i] ?? null); }, 1400);
    return () => clearInterval(t);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 60, rotate: -6 }}
      whileInView={{ opacity: 1, y: 0, rotate: -3 }}
      viewport={{ once: true }}
      transition={{ duration: 1, ease }}
      animate={{ y: [0, -12, 0] }}
      className="relative mx-auto w-[260px] rounded-[2.75rem] border-[10px] border-foreground bg-background p-4 shadow-soft"
    >
      <div className="mx-auto mb-4 h-5 w-24 rounded-full bg-foreground" />
      <div className="flex items-center justify-between text-[10px] font-bold">
        <span className="text-primary">Cellular & General Pathology · Q4</span>
        <span className="flex items-center gap-1 rounded-full bg-card px-2 py-1 shadow-soft"><Clock className="h-3 w-3" />08:42</span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary">
        <motion.div className="h-full bg-gradient-primary" animate={{ width: ["90%", "60%"] }} transition={{ duration: 8, repeat: Infinity }} />
      </div>
      <p className="mt-4 font-display text-sm font-semibold leading-snug">{demoQ.q}</p>
      <div className="mt-4 space-y-2">
        {demoQ.o.map((o, i) => (
          <motion.div
            key={o}
            animate={{ scale: sel === i ? 1.03 : 1 }}
            className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium transition-colors ${sel === i ? "border-primary bg-accent" : "border-border bg-card"}`}
          >
            <span className={`grid h-6 w-6 place-items-center rounded-lg text-[10px] font-bold ${sel === i ? "bg-gradient-primary text-primary-foreground" : "bg-secondary"}`}>{"ABCD"[i]}</span>
            {o}
            {sel === i && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-auto"><Check className="h-3.5 w-3.5 text-primary" /></motion.span>}
          </motion.div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className={`aspect-square rounded-md ${i < 3 ? "bg-gradient-primary" : i === 3 ? "bg-foreground" : "bg-secondary"}`} />
        ))}
      </div>
    </motion.div>
  );
}

export function Steps() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 50%"] });
  const h = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const steps = [
    { I: BookOpen, t: "Pick a course", d: "Enter your name and matric number, then choose your course." },
    { I: MousePointerClick, t: "Answer & flag", d: "Tap an option or press A–D on your keyboard." },
    { I: Keyboard, t: "Move fast", d: "Use ← → arrow keys to jump between questions." },
    { I: Trophy, t: "Get your score", d: "Your score appears the moment you submit." },
  ];
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-16 px-6 py-20 md:grid-cols-2">
      <div ref={ref} className="relative pl-10">
        <div className="absolute left-[15px] top-24 bottom-2 w-0.5 rounded-full bg-secondary">
          <motion.div style={{ height: h }} className="w-full rounded-full bg-gradient-primary" />
        </div>
        <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-10 -ml-10 font-display text-3xl font-bold md:text-4xl">
          How it <span className="text-primary">works</span>
        </motion.h2>
        <div className="space-y-10">
          {steps.map(({ I, t, d }, i) => (
            <motion.div key={t} initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.7, ease, delay: i * 0.05 }} className="relative">
              <motion.span whileInView={{ scale: [0, 1.3, 1] }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }} className="absolute -left-10 top-0 grid h-8 w-8 place-items-center rounded-full bg-card text-primary shadow-soft">
                <I className="h-4 w-4" />
              </motion.span>
              <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Step {i + 1}</div>
              <h3 className="mt-1 font-display text-lg font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </motion.div>
          ))}
        </div>
      </div>
      <PhoneDemo />
    </section>
  );
}

export function CursorGlow() {
  const x = useMotionValue(-200), y = useMotionValue(-200);
  const sx = useSpring(x, { stiffness: 140, damping: 22 }), sy = useSpring(y, { stiffness: 140, damping: 22 });
  const [active, setActive] = useState(false);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      x.set(e.clientX - 170);
      y.set(e.clientY - 170);
      setActive(true);
    };
    const down = (e: PointerEvent) => {
      x.set(e.clientX - 170);
      y.set(e.clientY - 170);
      setActive(true);
    };
    const leave = () => setActive(false);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);

  return (
    <motion.div
      style={{ x: sx, y: sy, opacity: active ? 1 : 0, scale: active ? 1 : 0.8 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="pointer-events-none fixed left-0 top-0 z-0 hidden h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,_rgba(120,104,255,0.28),_rgba(120,104,255,0.14)_35%,_transparent_72%)] blur-3xl md:block"
    />
  );
}
