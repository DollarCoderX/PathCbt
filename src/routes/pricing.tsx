import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Copy } from "lucide-react";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
});

function PricingPage() {
  const [selectedCourses, setSelectedCourses] = useState<string[]>(["PATH 302"]);
  const [coverage, setCoverage] = useState<"all" | "single">("all");
  const [duration, setDuration] = useState<"6" | "12">("6");

  const price = useMemo(() => {
    const count = Math.max(selectedCourses.length, 1);
    const base = coverage === "all" ? 2000 : 1200;
    const multiplier = duration === "12" ? 1.45 : 1;
    return Math.round(base * count * multiplier);
  }, [coverage, duration, selectedCourses.length]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(145,164,255,0.14),_transparent_32%),linear-gradient(180deg,#edf4ff_0%,#f3f7ff_30%,#f7f9ff_100%)] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <nav className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-white/60 px-4 py-2 text-sm font-medium text-foreground shadow-soft"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>

          <div className="rounded-full border border-border bg-white/60 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Pricing
          </div>
        </nav>

        <div className="rounded-[2rem] border border-border/70 bg-white/50 p-4 shadow-soft backdrop-blur-sm sm:p-6">
          <h1 className="font-display text-3xl font-bold tracking-[-0.06em] text-foreground">Price builder</h1>
          <p className="mt-2 text-sm text-muted-foreground">Choose the course set, coverage and duration.</p>

          <div className="mt-6 space-y-5">
            <div>
              <p className="mb-3 text-base font-semibold text-foreground">Courses</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  "PATH 302",
                  "PATH 304",
                  "PATH 306",
                  "PATH 401",
                  "PATH 402",
                  "PATH 403",
                  "PATH 404",
                ].map((course) => {
                  const active = selectedCourses.includes(course);
                  return (
                    <button
                      key={course}
                      type="button"
                      onClick={() => setSelectedCourses((prev) => prev.includes(course) ? prev.filter((item) => item !== course) : [...prev, course])}
                      className={`rounded-2xl border px-3 py-3 text-left text-sm font-semibold transition-all ${active ? "border-foreground bg-foreground text-background" : "border-border bg-card/60 text-foreground"}`}
                    >
                      {course}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-3 text-base font-semibold text-foreground">Question coverage</p>
              <div className="space-y-3">
                {([
                  { label: "All formats (MCQs, essays and practicals)", value: "all" as const },
                  { label: "One format only", value: "single" as const },
                ]).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setCoverage(option.value)}
                    className="flex w-full items-center gap-3 rounded-xl border border-border bg-card/50 px-3 py-3 text-left text-sm font-medium text-foreground"
                  >
                    <span className={`grid h-5 w-5 place-items-center rounded-full border-2 ${coverage === option.value ? "border-foreground bg-foreground" : "border-muted-foreground bg-transparent"}`}>
                      {coverage === option.value && <span className="h-2.5 w-2.5 rounded-full bg-background" />}
                    </span>
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-base font-semibold text-foreground">Access duration</p>
              <div className="flex flex-wrap gap-3">
                {([
                  { label: "6 months", value: "6" as const },
                  { label: "12 months", value: "12" as const },
                ]).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDuration(option.value)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${duration === option.value ? "border-foreground bg-foreground text-background" : "border-border bg-card/60 text-foreground"}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-[1.5rem] border border-border bg-card/80 p-4 shadow-soft">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Illustrative package price</p>
            <div className="mt-3 font-display text-4xl font-bold tabular-nums text-foreground">
              {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(price)}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {selectedCourses.length || 1} course{selectedCourses.length !== 1 ? "s" : ""} • {coverage === "all" ? "all question formats" : "single format"} • {duration} months
            </p>

            <button
              type="button"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background"
            >
              <Copy className="h-4 w-4" />
              Copy package details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
