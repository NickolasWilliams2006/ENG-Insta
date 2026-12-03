import Link from "next/link";
import { Brain, ChevronRight, Film, HelpCircle, Layers, Sparkles, Target } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getStudyHub } from "@/lib/services/study";
import { countdown, pct, timeAgo } from "@/lib/format";
import { Ring } from "@/components/ui/Ring";
import { NewExamButton, StartPracticeButton } from "@/components/study/StudyActions";

export const metadata = { title: "Study" };

export default async function StudyPage() {
  const user = await requireUser();
  const hub = getStudyHub(user);
  const upcoming = hub.exams.filter((e) => !e.past);
  const past = hub.exams.filter((e) => e.past);

  const modes = [
    { href: "/study/review", icon: Layers, title: "Review due cards", sub: hub.due ? `${hub.due} ready — spaced repetition` : "Nothing due — you're on schedule", accent: hub.due > 0 },
    { href: "/?mode=questions", icon: HelpCircle, title: "Quiz me", sub: "Questions only, mixed across topics" },
    { href: "/?mode=learn", icon: Sparkles, title: "Learn something new", sub: "Concepts and reels you haven't seen" },
    { href: "/reels", icon: Film, title: "Reels", sub: "Short animated explainers" },
    { href: "/assistant", icon: Brain, title: "Ask the assistant", sub: "Grounded in your documents" },
  ];

  return (
    <div className="mx-auto max-w-[760px] px-4 pb-16 pt-4 sm:pt-8">
      <h1 className="text-2xl font-extrabold tracking-tight">Study</h1>
      <p className="mt-1 text-sm text-fg-muted">Pick a mode, prepare for an exam, or test yourself under exam conditions.</p>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        {modes.map((m) => (
          <Link key={m.href} href={m.href} className={`card flex items-center gap-3 p-4 transition hover:bg-soft ${m.accent ? "ring-2 ring-brand" : ""}`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${m.accent ? "brand-gradient text-white" : "bg-muted"}`}>
              <m.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{m.title}</span>
              <span className="block truncate text-sm text-fg-muted">{m.sub}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-fg-subtle" />
          </Link>
        ))}
      </section>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Target className="h-5 w-5" /> Exams
          </h2>
          <NewExamButton courses={hub.courses} />
        </div>
        {upcoming.length === 0 ? (
          <div className="card p-6 text-center text-sm text-fg-muted">
            No upcoming exams. Add one and your feed will shift toward its topics as the date gets closer.
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((e) => {
              const cd = countdown(e.examDate);
              return (
                <Link key={e.id} href={`/exams/${e.id}`} className="card flex items-center gap-4 p-4 transition hover:bg-soft">
                  <Ring value={e.readiness} size={58} tone="auto" label={pct(e.readiness)} sub="ready" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate font-semibold">{e.name}</span>
                      <span className="shrink-0 text-xs font-bold text-brand">{cd.label}</span>
                    </div>
                    <div className="truncate text-sm text-fg-muted">
                      {e.course?.emoji} {e.course?.name} · {new Date(e.examDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </div>
                    {e.weakest.length > 0 && <div className="mt-1 truncate text-xs text-fg-subtle">Weakest: {e.weakest.join(", ")}</div>}
                  </div>
                  <ChevronRight className="h-4 w-4 text-fg-subtle" />
                </Link>
              );
            })}
          </div>
        )}
        {past.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-fg-muted">Past exams ({past.length})</summary>
            <ul className="mt-2 space-y-1">
              {past.map((e) => (
                <li key={e.id}>
                  <Link href={`/exams/${e.id}`} className="text-link hover:underline">
                    {e.name}
                  </Link>{" "}
                  <span className="text-fg-subtle">· {new Date(e.examDate).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Practice exams</h2>
          {hub.courses.length > 0 && <StartPracticeButton courses={hub.courses} ai={hub.ai} label="New practice exam" />}
        </div>
        {hub.practice.length === 0 ? (
          <div className="card p-6 text-center text-sm text-fg-muted">
            Timed practice exams mix instructor-provided questions, your question bank and (with an API key) new AI-written questions — each one labeled.
          </div>
        ) : (
          <div className="card divide-y divide-line-soft">
            {hub.practice.map((p) => (
              <Link key={p.id} href={`/practice/${p.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-soft">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.title}</div>
                  <div className="text-xs text-fg-muted">
                    {p.engine === "claude" ? "AI + question bank" : "Question bank"} · {timeAgo(p.createdAt)}
                  </div>
                </div>
                {p.status === "submitted" ? (
                  <span className={`text-sm font-bold tabular-nums ${(p.score ?? 0) >= 0.7 ? "text-success" : (p.score ?? 0) >= 0.5 ? "text-warning" : "text-danger"}`}>{pct(p.score)}</span>
                ) : p.status === "ready" ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">Continue</span>
                ) : p.status === "failed" ? (
                  <span className="text-xs font-semibold text-danger">Failed</span>
                ) : (
                  <span className="text-xs text-fg-muted">Generating…</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
