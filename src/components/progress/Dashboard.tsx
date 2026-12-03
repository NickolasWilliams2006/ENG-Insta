"use client";

import Link from "next/link";
import { Brain, CalendarClock, Flame, Info, Sparkles, Target, TriangleAlert } from "lucide-react";
import { BarList, ColumnChart, Legend, LineChart, SegmentedBar, TableView } from "@/components/charts/Charts";
import { MasteryChip } from "@/components/study/MasteryChip";
import { LEVEL_LABELS } from "@/lib/learning/mastery";
import { CONFIDENCE_OPTIONS } from "@/components/post/labels";
import { pct } from "@/lib/format";
import type { Progress } from "@/lib/services/progress";
import type { BadgeDef } from "@/lib/gamification/badges";

const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

const LEVEL_COLOR: Record<string, string> = {
  new: "var(--bg-muted)",
  seen: "var(--ord-1)",
  learning: "var(--ord-2)",
  understood: "var(--ord-3)",
  retained: "var(--ord-4)",
  mastered: "var(--ord-5)",
};

function Tile({ label, value, sub, icon: Icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon: React.ElementType }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-fg-muted">{sub}</div>}
    </div>
  );
}

function Panel({ title, sub, children, className }: { title: string; sub?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-4 sm:p-5 ${className ?? ""}`}>
      <h2 className="font-semibold">{title}</h2>
      {sub && <p className="mt-0.5 text-xs text-fg-muted">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Dashboard({ p, badges }: { p: Progress; badges: BadgeDef[] }) {
  const earned = new Map(p.badges.map((b) => [b.badge, b.earnedAt]));
  const byCourse = new Map<string, typeof p.topics>();
  for (const t of p.topics) byCourse.set(t.courseId, [...(byCourse.get(t.courseId) ?? []), t]);
  const confidenceLabel = Object.fromEntries(CONFIDENCE_OPTIONS.map((c) => [c.value, `${c.emoji} ${c.label}`]));
  const noData = p.answered === 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={Brain} label="Predicted recall now" value={p.meanRetention === null ? "—" : pct(p.meanRetention)} sub={`across ${p.cardsTracked} cards you've reviewed`} />
        <Tile icon={CalendarClock} label="Reviews due today" value={p.dueToday} sub={p.dueNow ? `${p.dueNow} ready now` : "none ready right now"} />
        <Tile icon={Flame} label="Goal streak" value={`${p.streak} day${p.streak === 1 ? "" : "s"}`} sub={`best ${p.bestStreak} · goal ${p.dailyGoal} answers/day`} />
        <Tile icon={Sparkles} label={`Level ${p.level.level}`} value={`${p.xp.toLocaleString("en-US")} XP`} sub={`${Math.round(p.level.progress * 100)}% to level ${p.level.level + 1}`} />
      </div>

      {noData && (
        <div className="card flex items-start gap-3 p-4 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" />
          <p>
            Answer a few questions in your <Link href="/" className="text-link">feed</Link> and this page fills in with what you actually remember — memory models need real
            recall attempts, not time spent.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="From seeing to remembering" sub="Seeing a post isn't learning it. Each step needs more evidence than the last.">
          <BarList
            rows={p.funnel.map((f) => ({ key: f.key, label: f.label, value: f.n, hint: f.hint }))}
            max={Math.max(1, p.funnel[0]?.n ?? 1)}
          />
          <TableView columns={["Stage", "Posts", "Meaning"]} rows={p.funnel.map((f) => [f.label, f.n, f.hint])} />
        </Panel>

        <Panel title="Is the memory model right about you?" sub="On reviews at least a day apart: what it predicted you'd recall vs what you actually did.">
          {p.memoryCheck ? (
            <div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-fg-muted">Predicted recall</div>
                  <div className="text-2xl font-semibold tabular-nums">{pct(p.memoryCheck.predicted)}</div>
                </div>
                <div>
                  <div className="text-xs text-fg-muted">Actual recall</div>
                  <div className="text-2xl font-semibold tabular-nums">{pct(p.memoryCheck.actual)}</div>
                </div>
              </div>
              <p className="mt-3 text-sm text-fg-muted">
                {Math.abs(p.memoryCheck.actual - p.memoryCheck.predicted) < 0.08
                  ? "Close match — your review schedule is well tuned."
                  : p.memoryCheck.actual > p.memoryCheck.predicted
                    ? "You remember more than predicted. Intervals will stretch as more reviews come in."
                    : "You remember less than predicted. Expect shorter intervals and more reviews for a while."}{" "}
                Based on {p.memoryCheck.reviews} review{p.memoryCheck.reviews === 1 ? "" : "s"}.
              </p>
            </div>
          ) : (
            <p className="text-sm text-fg-muted">Not enough spaced reviews yet. This appears once you&apos;ve reviewed cards on different days.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Upcoming reviews" sub="Cards due each day for the next two weeks.">
          <ColumnChart
            data={p.forecast.map((f, i) => ({
              key: f.day,
              label: i === 0 ? "Today" : dayLabel(f.day, { day: "numeric" }),
              title: i === 0 ? "Today" : dayLabel(f.day, { weekday: "short", month: "short", day: "numeric" }),
              values: [f.due],
            }))}
            series={[{ name: "Reviews due", color: "var(--series-1)" }]}
            labelEvery={2}
            valueLabel={(d) => `${d.values[0]} review${d.values[0] === 1 ? "" : "s"} due`}
          />
          <TableView columns={["Day", "Reviews due"]} rows={p.forecast.map((f) => [f.day, f.due])} />
        </Panel>
        <Panel title="If you stopped studying today" sub="Average predicted recall of everything you've reviewed, day by day. This is forgetting in action.">
          {p.forecast[0]?.recall === null ? (
            <p className="text-sm text-fg-muted">No reviewed cards yet.</p>
          ) : (
            <LineChart
              points={p.forecast.map((f, i) => ({
                key: f.day,
                label: i === 0 ? "Today" : dayLabel(f.day, { day: "numeric" }),
                title: i === 0 ? "Today" : dayLabel(f.day, { weekday: "short", month: "short", day: "numeric" }),
                value: f.recall,
              }))}
              labelEvery={2}
            />
          )}
          <TableView columns={["Day", "Predicted recall"]} rows={p.forecast.map((f) => [f.day, f.recall === null ? "—" : pct(f.recall)])} />
        </Panel>
      </div>

      <Panel
        title="Daily practice · last 30 days"
        sub={
          <>
            Answers per day. A dot under a day means you hit your goal. <span className="text-fg">Today: {p.today.answered} answered, {p.today.correct} correct.</span>
          </>
        }
      >
        <div className="mb-3">
          <Legend items={[{ name: "Correct", color: "var(--series-1)" }, { name: "Incorrect", color: "var(--series-2)" }]} />
        </div>
        <ColumnChart
          data={p.activity.map((a) => ({
            key: a.day,
            label: dayLabel(a.day, { month: "short", day: "numeric" }),
            title: dayLabel(a.day, { weekday: "short", month: "short", day: "numeric" }),
            values: [a.correct, Math.max(0, a.answered - a.correct)],
            marker: a.goalMet,
          }))}
          series={[
            { name: "Correct", color: "var(--series-1)" },
            { name: "Incorrect", color: "var(--series-2)" },
          ]}
          labelEvery={7}
          markerLabel="✓ Daily goal met"
          height={180}
        />
        <TableView
          columns={["Day", "Answered", "Correct", "Reviews", "XP", "Goal met"]}
          rows={p.activity.map((a) => [a.day, a.answered, a.correct, a.reviewed, a.xp, a.goalMet ? "Yes" : "—"])}
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Memory strength" sub="How long each reviewed card is expected to last before recall drops to 90% (FSRS stability).">
          <BarList rows={p.stabilityBuckets.map((b, i) => ({ key: b.label, label: b.label, value: b.count, color: `var(--ord-${i + 1})` }))} />
          <TableView columns={["Stability", "Cards"]} rows={p.stabilityBuckets.map((b) => [b.label, b.count])} />
        </Panel>
        <Panel title="Confidence vs reality" sub="How often you were right at each confidence level. Big gaps mean misjudged knowledge.">
          {p.calibration.every((c) => c.n === 0) ? (
            <p className="text-sm text-fg-muted">Rate your confidence when you answer and this will show how well-calibrated you are.</p>
          ) : (
            <BarList
              rows={p.calibration.map((c) => ({
                key: c.confidence,
                label: confidenceLabel[c.confidence] ?? c.confidence,
                value: c.accuracy === null ? 0 : Math.round(c.accuracy * 100),
                note: `${c.n} answer${c.n === 1 ? "" : "s"}`,
                hint: c.accuracy === null ? "No answers at this level yet" : `Correct ${pct(c.accuracy)} of the time`,
              }))}
              max={100}
              format={(v) => `${v}%`}
            />
          )}
          <TableView columns={["Confidence", "Answers", "Accuracy"]} rows={p.calibration.map((c) => [c.confidence, c.n, c.accuracy === null ? "—" : pct(c.accuracy)])} />
        </Panel>
      </div>

      <Panel title="Mastery by topic" sub="Seen → Learning → Understood → Retained → Mastered. Retained and Mastered require correct recall on separate days.">
        <SegmentedBar parts={p.levelCounts.map((l) => ({ key: l.level, label: LEVEL_LABELS[l.level], value: l.n, color: LEVEL_COLOR[l.level] }))} />
        <div className="mt-5 space-y-5">
          {[...byCourse.entries()].map(([courseId, topics]) => (
            <div key={courseId}>
              <Link href={`/library/${courseId}`} className="text-sm font-semibold hover:underline">
                {topics[0].courseEmoji} {topics[0].courseName}
              </Link>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-fg-muted">
                      <th className="py-1.5 pr-3 font-medium">Topic</th>
                      <th className="py-1.5 pr-3 font-medium">Level</th>
                      <th className="py-1.5 pr-3 text-right font-medium">Recall now</th>
                      <th className="py-1.5 pr-3 text-right font-medium">Accuracy</th>
                      <th className="py-1.5 text-right font-medium">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topics.map((t) => (
                      <tr key={t.topicId} className="border-t border-line-soft">
                        <td className="py-2 pr-3">
                          <Link href={`/library/${courseId}?topic=${t.topicId}`} className="hover:underline">
                            {t.name}
                          </Link>
                        </td>
                        <td className="py-2 pr-3">
                          <MasteryChip level={t.level} />
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{t.retention === null ? "—" : pct(t.retention)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{t.attempts ? pct(t.accuracy) : "—"}</td>
                        <td className="py-2 text-right tabular-nums">{t.due || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Needs attention" sub="Lowest accuracy and recall among topics you've practiced.">
          {p.weakTopics.length === 0 ? (
            <p className="text-sm text-fg-muted">Nothing flagged yet.</p>
          ) : (
            <ul className="space-y-2">
              {p.weakTopics.map((t) => (
                <li key={t.topicId} className="flex items-center justify-between gap-2 text-sm">
                  <Link href={`/?course=${t.courseId}&topic=${t.topicId}&mode=questions`} className="truncate hover:underline">
                    <Target className="mr-1.5 inline h-3.5 w-3.5 text-fg-muted" />
                    {t.name}
                  </Link>
                  <span className="shrink-0 text-xs text-fg-muted">
                    {pct(t.accuracy)} accuracy{t.retention !== null ? ` · ${pct(t.retention)} recall` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Possible misconceptions" sub={`Wrong answers you marked "I knew this" — confident mistakes are worth a closer look.`}>
          {p.misconceptions.length === 0 ? (
            <p className="text-sm text-fg-muted">No confident mistakes recorded.</p>
          ) : (
            <ul className="space-y-2">
              {p.misconceptions.map((t) => (
                <li key={t.topicId} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">
                    <TriangleAlert className="mr-1.5 inline h-3.5 w-3.5 text-warning" />
                    {t.name}
                  </span>
                  <Link href={`/assistant?q=${encodeURIComponent(`Explain ${t.name} — I keep getting it wrong`)}`} className="shrink-0 text-xs font-semibold text-link">
                    {t.overconfident} confident miss{t.overconfident === 1 ? "" : "es"} · Ask why
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Badges" sub="Earned for recall, retention and consistency — never for time spent.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {badges.map((b) => {
            const at = earned.get(b.key);
            return (
              <div key={b.key} className={`rounded-xl border border-line-soft p-3 ${at ? "" : "opacity-45 grayscale"}`} title={b.description}>
                <div className="text-2xl">{b.emoji}</div>
                <div className="mt-1 text-sm font-semibold">{b.name}</div>
                <div className="text-xs text-fg-muted">{at ? `Earned ${new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : b.description}</div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
