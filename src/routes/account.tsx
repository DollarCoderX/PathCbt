import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, LockKeyhole, MessageCircle, ShieldCheck } from "lucide-react";
import { courses, questionFormats } from "@/lib/courses";
import { createPaymentRequest, getPortalSnapshot, registerStudent, signIn, signOut } from "@/lib/portal-server";

export const Route = createFileRoute("/account")({
  loader: () => getPortalSnapshot(),
  head: () => ({ meta: [{ title: "Student access — PathCBT" }] }),
  component: AccountPage,
});

function AccountPage() {
  const snapshot = Route.useLoaderData();
  const router = useRouter();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [whatsAppUrl, setWhatsAppUrl] = useState("");

  const authenticate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegistering) {
        await registerStudent({ data: { email, password } });
      } else {
        await signIn({ data: { email, password } });
      }
      await router.invalidate();
      setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in right now.");
    } finally {
      setBusy(false);
    }
  };

  const requestAccess = async (option: (typeof snapshot.options)[number]) => {
    setError("");
    setWhatsAppUrl("");
    setBusy(true);
    try {
      const request = await createPaymentRequest({
        data: {
          courseSlug: option.courseSlug,
          format: option.format,
          difficulty: option.difficulty,
        },
      });
      const courseTitle = courses.find((course) => course.slug === request.courseTitle)?.title ?? request.courseTitle;
      const text = [
        "PathCBT payment receipt",
        `Student email: ${request.email}`,
        `Course: ${courseTitle}`,
        `Format: ${option.format.toUpperCase()}`,
        `Difficulty: Level ${option.difficulty}`,
        `Amount: NGN ${request.amountNaira.toLocaleString()}`,
        `Request: ${request.paymentId}`,
        "I have completed the bank transfer. My receipt is attached.",
      ].join("\n");
      setWhatsAppUrl(`https://wa.me/${snapshot.paymentAccount.whatsappNumber}?text=${encodeURIComponent(text)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create a payment request.");
    } finally {
      setBusy(false);
    }
  };

  const formatLabel = (format: string) =>
    questionFormats.find((item) => item.value === format)?.label ?? format;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(145,164,255,0.12),_transparent_34%),linear-gradient(180deg,#edf4ff_0%,#f7f9ff_55%,#fff_100%)] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <nav className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border bg-white/70 px-4 py-2 text-sm font-medium shadow-soft">
            <ArrowLeft className="h-4 w-4" /> Portal
          </Link>
          <Link to="/admin" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ShieldCheck className="h-4 w-4" /> Admin
          </Link>
        </nav>

        {!snapshot.user ? (
          <section className="mx-auto grid max-w-4xl overflow-hidden rounded-[2rem] border border-border/70 bg-white/80 shadow-soft md:grid-cols-[1fr_0.85fr]">
            <div className="p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Student account</p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">
                {isRegistering ? "Create your account" : "Welcome back"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Sign in to open free practice or request access to paid exams.
              </p>
              <form className="mt-7 space-y-4" onSubmit={authenticate}>
                <label className="block text-sm font-semibold">
                  Email
                  <input
                    autoComplete="email"
                    className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 font-normal outline-none focus:border-primary"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Password
                  <input
                    autoComplete={isRegistering ? "new-password" : "current-password"}
                    className="mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 font-normal outline-none focus:border-primary"
                    type="password"
                    minLength={10}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  {isRegistering && <span className="mt-1 block text-xs font-normal text-muted-foreground">Use at least 10 characters.</span>}
                </label>
                {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
                <button disabled={busy} className="w-full rounded-full bg-foreground px-5 py-3 font-semibold text-background disabled:opacity-60">
                  {busy ? "Please wait…" : isRegistering ? "Create account" : "Sign in"}
                </button>
              </form>
              <button
                type="button"
                onClick={() => { setIsRegistering((value) => !value); setError(""); }}
                className="mt-4 w-full text-center text-sm font-semibold text-primary"
              >
                {isRegistering ? "Already registered? Sign in" : "New student? Create an account"}
              </button>
            </div>
            <div className="flex flex-col justify-between bg-slate-950 p-7 text-white sm:p-10">
              <BookOpen className="h-7 w-7 text-sky-300" />
              <div>
                <h2 className="font-display text-2xl font-bold">Your pathology practice, in one place.</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">Access follows your account, so approved purchases work across your devices.</p>
              </div>
              <p className="mt-8 text-xs text-slate-400">Questions and exam answers are kept on the server.</p>
            </div>
          </section>
        ) : (
          <section>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Student dashboard</p>
                <h1 className="mt-2 font-display text-3xl font-bold">Choose what to practise</h1>
                <p className="mt-1 text-sm text-muted-foreground">Signed in as {snapshot.user.email}</p>
              </div>
              <button
                type="button"
                onClick={async () => { await signOut(); await router.invalidate(); }}
                className="rounded-full border border-border bg-white/70 px-4 py-2 text-sm font-semibold"
              >
                Sign out
              </button>
            </div>

            {snapshot.user.role === "admin" && (
              <Link to="/admin" className="mb-5 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm font-semibold">
                <span>Open the admin dashboard</span><ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {error && <p role="alert" className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {snapshot.options.map((option) => {
                const course = courses.find((item) => item.slug === option.courseSlug);
                const format = formatLabel(option.format);
                return (
                  <article key={`${option.courseSlug}-${option.format}-${option.difficulty}`} className="flex flex-col rounded-2xl border border-border/70 bg-white/85 p-5 shadow-soft">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold">{course?.title ?? option.courseSlug}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{format} · Level {option.difficulty}</p>
                      </div>
                      {option.hasAccess ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Available
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                          <LockKeyhole className="h-3.5 w-3.5" /> Paid
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">
                      {option.questionCount} {option.questionCount === 1 ? "question" : "questions"}
                      {!option.isFree && ` · NGN ${option.priceNaira.toLocaleString()}`}
                    </p>
                    {option.hasAccess ? (
                      option.questionCount > 0 ? (
                        <Link
                          to="/exam/$course"
                          params={{ course: option.courseSlug }}
                          search={{ format: option.format, difficulty: option.difficulty }}
                          className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background"
                        >
                          Start practice <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-muted-foreground">Questions are being prepared for this level and format.</p>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => requestAccess(option)}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                      >
                        Request access <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <section className="mt-8 rounded-2xl border border-border/70 bg-white/80 p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold">Bank transfer</h2>
              <p className="mt-1 text-sm text-muted-foreground">After requesting a paid exam, transfer the exact amount and send the receipt using WhatsApp.</p>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-xs text-muted-foreground">Bank</dt><dd className="mt-1 font-semibold">{snapshot.paymentAccount.bank}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Account name</dt><dd className="mt-1 font-semibold">{snapshot.paymentAccount.accountName}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Account number</dt><dd className="mt-1 font-semibold">{snapshot.paymentAccount.accountNumber}</dd></div>
              </dl>
              {whatsAppUrl && (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white"
                >
                  <MessageCircle className="h-4 w-4" /> Send receipt on WhatsApp
                </a>
              )}
            </section>
          </section>
        )}
      </div>
    </main>
  );
}
