import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  LockKeyhole,
  Flame,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { courses, questionFormats } from "@/lib/courses";
import {
  createPaymentRequest,
  getPortalSnapshot,
  registerStudent,
  signIn,
  signOut,
} from "@/lib/portal-server";
import { motion } from "framer-motion";
import { iosEntrance, iosSoftSpring, iosSpring } from "@/components/spring-motion";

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
  const [paymentNotice, setPaymentNotice] = useState("");

  const authenticate = async (event: FormEvent<HTMLFormElement>) => {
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
    setPaymentNotice("");
    document.getElementById("bank-transfer")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setBusy(true);
    try {
      const request = await createPaymentRequest({
        data: {
          courseSlug: option.courseSlug,
          format: option.format,
          difficulty: option.difficulty,
        },
      });
      const text = [
        "PathCBT payment receipt",
        `Student email: ${request.email}`,
        `Course: ${request.courseTitle}`,
        `Format: ${option.format.toUpperCase()}`,
        `Difficulty: Level ${option.difficulty}`,
        `Amount: NGN ${request.amountNaira.toLocaleString()}`,
        `Request: ${request.paymentId}`,
        "I have completed the bank transfer. My receipt is attached.",
      ].join("\n");
      setWhatsAppUrl(
        `https://wa.me/${snapshot.paymentAccount.whatsappNumber}?text=${encodeURIComponent(text)}`,
      );
      setPaymentNotice(
        "Payment request created. The bank details and WhatsApp receipt button are below.",
      );
      window.alert(
        "To activate your access, scroll to the bottom of the page, pay the required amount into the bank account provided, and send your proof of payment to the WhatsApp number displayed there. Your access will be activated upon payment verification.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create a payment request.");
    } finally {
      setBusy(false);
    }
  };

  const logOut = async () => {
    setError("");
    setBusy(true);
    try {
      await signOut();
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign out right now.");
    } finally {
      setBusy(false);
    }
  };

  const formatLabel = (format: string) =>
    questionFormats.find((item) => item.value === format)?.label ?? format;
  const paymentAccounts = snapshot.paymentAccount.accounts ?? [
    {
      bank: snapshot.paymentAccount.bank,
      accountName: snapshot.paymentAccount.accountName,
      accountNumber: snapshot.paymentAccount.accountNumber,
    },
  ];
  const progressDays = snapshot.studyProgress?.lastSevenDays ?? [];
  const maxDailyActivity = Math.max(...progressDays.map((day) => day.count), 1);

  return (
    <motion.main
      {...iosEntrance}
      transition={iosSoftSpring}
      className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(145,164,255,0.12),_transparent_34%),linear-gradient(180deg,#edf4ff_0%,#f7f9ff_55%,#fff_100%)] px-4 py-6 sm:px-6"
    >
      <div className="mx-auto max-w-5xl">
        <nav className="mb-8 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-white/70 px-4 py-2 text-sm font-medium shadow-soft"
          >
            <ArrowLeft className="h-4 w-4" /> Portal
          </Link>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ShieldCheck className="h-4 w-4" /> Admin
          </Link>
        </nav>

        {!snapshot.user ? (
          <section className="mx-auto grid max-w-4xl overflow-hidden rounded-[2rem] border border-border/70 bg-white/80 shadow-soft md:grid-cols-[1fr_0.85fr]">
            <div className="p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Student account
              </p>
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
                  {isRegistering && (
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                      Use at least 10 characters.
                    </span>
                  )}
                </label>
                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    {error}
                  </p>
                )}
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  transition={iosSpring}
                  disabled={busy}
                  className="w-full rounded-full bg-foreground px-5 py-3 font-semibold text-background disabled:opacity-60"
                >
                  {busy ? "Please wait…" : isRegistering ? "Create account" : "Sign in"}
                </motion.button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setIsRegistering((value) => !value);
                  setError("");
                }}
                className="mt-4 w-full text-center text-sm font-semibold text-primary"
              >
                {isRegistering ? "Already registered? Sign in" : "New student? Create an account"}
              </button>
            </div>
            <div className="flex flex-col justify-between bg-slate-950 p-7 text-white sm:p-10">
              <BookOpen className="h-7 w-7 text-sky-300" />
              <div>
                <h2 className="font-display text-2xl font-bold">
                  Your pathology practice, in one place.
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Access follows your account, so approved purchases work across your devices.
                </p>
              </div>
              <p className="mt-8 text-xs text-slate-400">
                Questions and exam answers are kept on the server.
              </p>
            </div>
          </section>
        ) : (
          <section>
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Student dashboard
                </p>
                <h1 className="mt-2 font-display text-3xl font-bold">Choose what to practise</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Signed in as {snapshot.user.email}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void logOut()}
                className="rounded-full border border-border bg-white/70 px-4 py-2 text-sm font-semibold"
              >
                {busy ? "Please wait…" : "Sign out"}
              </button>
            </div>

            {snapshot.user.role === "admin" && (
              <Link
                to="/admin"
                className="mb-5 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm font-semibold"
              >
                <span>Open the admin dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {error && (
              <p
                role="alert"
                className="mb-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            {snapshot.studyProgress && (
              <section
                aria-label="Study progress"
                className="mb-7 rounded-2xl border border-primary/15 bg-white/90 p-5 shadow-soft sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                      Study progress
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold">Small steps add up</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Your completed practice, saved to your account.
                    </p>
                  </div>
                  <Flame className="mt-1 h-6 w-6 shrink-0 text-orange-500" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="font-display text-2xl font-bold">
                      {snapshot.studyProgress.completedExams}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">Exams completed</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="font-display text-2xl font-bold">
                      {snapshot.studyProgress.streakDays}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Day{snapshot.studyProgress.streakDays === 1 ? "" : "s"} study streak
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <p className="mb-3 text-sm font-semibold">Practice activity · last 7 days</p>
                  <div className="grid grid-cols-7 gap-2" aria-label="Daily completed exams">
                    {progressDays.map((day) => (
                      <div
                        key={day.date}
                        className="min-w-0 text-center"
                        aria-label={`${day.count} exams on ${day.date}`}
                      >
                        <div className="flex h-20 items-end justify-center rounded-lg bg-slate-50 px-1">
                          <div
                            className="w-full max-w-5 rounded-t-md bg-primary/75"
                            style={{
                              height: `${day.count === 0 ? 8 : Math.max(14, (day.count / maxDailyActivity) * 100)}%`,
                            }}
                          />
                        </div>
                        <p className="mt-2 text-[10px] font-medium text-muted-foreground">
                          {new Date(`${day.date}T12:00:00.000Z`).toLocaleDateString(undefined, {
                            weekday: "short",
                            timeZone: "UTC",
                          })}
                        </p>
                        <p className="text-xs font-semibold">{day.count}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {snapshot.studyProgress.completedExams === 0 && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Finish your first exam to start building your progress history.
                  </p>
                )}
              </section>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {snapshot.options.map((option) => {
                const course = courses.find((item) => item.slug === option.courseSlug);
                const format = formatLabel(option.format);
                return (
                  <motion.article
                    layout
                    initial={{ opacity: 0, y: 18, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    whileHover={{ y: -3 }}
                    transition={{ ...iosSoftSpring, delay: Number(option.difficulty) * 0.03 }}
                    key={`${option.courseSlug}-${option.format}-${option.difficulty}`}
                    className="flex flex-col rounded-2xl border border-border/70 bg-white/85 p-5 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold">
                          {course?.title ?? option.courseSlug}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {format} · Level {option.difficulty}
                        </p>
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
                    {option.questionCount === 0 ? (
                      <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-muted-foreground">
                        Questions are being prepared for this level and format.
                      </p>
                    ) : option.hasAccess ? (
                      <motion.div whileTap={{ scale: 0.97 }} transition={iosSpring}>
                        <Link
                          to="/exam/$course"
                          params={{ course: option.courseSlug }}
                          search={{ format: option.format, difficulty: option.difficulty }}
                          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background"
                        >
                          Start practice <ArrowRight className="h-4 w-4" />
                        </Link>
                      </motion.div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void requestAccess(option)}
                        className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                      >
                        {busy ? "Creating request…" : "Request access"} <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </motion.article>
                );
              })}
            </div>

            <section id="bank-transfer" className="mt-8 scroll-mt-6 rounded-2xl border border-border/70 bg-white/80 p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold">Bank transfer</h2>
              {paymentNotice && (
                <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  {paymentNotice}
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                After requesting a paid exam, transfer the exact amount and send the receipt using
                WhatsApp.
              </p>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {paymentAccounts.map((account) => (
                  <div key={account.bank} className="rounded-xl border border-border/70 bg-white p-4">
                    <p className="font-semibold">{account.bank}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Account name</p>
                    <p className="font-medium">{account.accountName}</p>
                    <p className="mt-2 text-xs text-muted-foreground">Account number</p>
                    <p className="font-semibold tracking-wide">{account.accountNumber}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <div>
                  <dt className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp
                  </dt>
                  <dd className="mt-1 font-semibold">
                    <a
                      href={`https://wa.me/${snapshot.paymentAccount.whatsappNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                    >
                      +{snapshot.paymentAccount.whatsappNumber}
                    </a>
                  </dd>
                </div>
              </div>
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
    </motion.main>
  );
}
