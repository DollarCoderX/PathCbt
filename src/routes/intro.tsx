import { createFileRoute, Navigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { CloudScene } from "@/components/cloud-scene";
import { BrandSeal } from "@/components/landing-sections";

export const Route = createFileRoute("/intro")({
  component: IntroPage,
});

function IntroPage() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      sessionStorage.setItem("pathcbt-intro-complete", "true");
      setDone(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  if (done) {
    return <Navigate to="/" replace />;
  }

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(180,198,255,0.38),_transparent_38%),rgba(255,255,255,0.96)]"
    >
      <div aria-hidden="true" className="absolute inset-0">
        <CloudScene />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.82),_transparent_60%)]" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5"
        >
          <BrandSeal compact />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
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
