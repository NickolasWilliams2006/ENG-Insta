"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

/*
 * Small SVG/HTML chart kit for the retention dashboard.
 * Spec: thin marks (≤24px bars, 4px rounded data-end, square at the baseline), 2px lines, hairline solid
 * gridlines, 2px surface gap between stacked segments, ≥8px end-dots with a 2px surface ring,
 * hover tooltips on every mark, text in text tokens (never the series color), a legend for ≥2 series.
 * Colors come from validated CSS tokens (--series-*, --ord-*) defined for light and dark in globals.css.
 */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Clean axis ticks: 0 … niceMax in 3–5 round steps. */
export function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = 0; v <= top + step / 1e6; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

const fmtTick = (v: number) => (v >= 10_000 ? `${Math.round(v / 1000)}K` : v.toLocaleString("en-US"));

function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: React.ReactNode }) {
  const left = Math.min(Math.max(x, 70), Math.max(70, width - 70));
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line-soft bg-elev px-2.5 py-1.5 text-xs shadow-[var(--shadow)]"
      style={{ left, top: y - 8 }}
    >
      {children}
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
      {items.map((i) => (
        <span key={i.name} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: i.color }} />
          {i.name}
        </span>
      ))}
    </div>
  );
}

/** Rect with only the top corners rounded (data-end), square at the baseline. */
function topRoundedRect(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

export interface ColumnDatum {
  key: string;
  label: string; // axis label (short)
  values: number[]; // one per series, stacked bottom → top
  title?: string; // tooltip heading
  marker?: boolean; // e.g. "goal met" tick under the column
}

/** Vertical columns, optionally stacked. Hover any column band for its tooltip. */
export function ColumnChart({
  data,
  series,
  height = 160,
  labelEvery = 1,
  valueLabel,
  markerLabel,
}: {
  data: ColumnDatum[];
  series: { name: string; color: string }[];
  height?: number;
  labelEvery?: number;
  valueLabel?: (d: ColumnDatum) => string;
  markerLabel?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 32;
  const padB = 22;
  const padT = 8;
  const plotW = Math.max(0, width - padL);
  const plotH = height - padB - padT;
  const totals = data.map((d) => d.values.reduce((a, b) => a + b, 0));
  const ticks = niceTicks(Math.max(1, ...totals));
  const top = ticks[ticks.length - 1];
  const band = data.length ? plotW / data.length : 0;
  const barW = Math.max(2, Math.min(24, band * 0.62));
  const y = (v: number) => padT + plotH - (v / top) * plotH;

  return (
    <div ref={ref} className="relative select-none" onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={series.map((s) => s.name).join(", ")}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" strokeWidth={1} />
              <text x={padL - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-muted text-[10px] tabular-nums">
                {fmtTick(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = padL + band * i + band / 2;
            let acc = 0;
            const lastNonZero = d.values.reduce((last, v, j) => (v > 0 ? j : last), -1);
            return (
              <g key={d.key} opacity={hover === null || hover === i ? 1 : 0.55}>
                {d.values.map((v, j) => {
                  if (v <= 0) return null;
                  const y0 = y(acc);
                  acc += v;
                  const y1 = y(acc);
                  const gap = j > 0 ? 2 : 0; // surface gap between stacked segments
                  const h = Math.max(0, y0 - y1 - gap);
                  return j === lastNonZero ? (
                    <path key={j} d={topRoundedRect(cx - barW / 2, y1, barW, h, 4)} fill={series[j].color} />
                  ) : (
                    <rect key={j} x={cx - barW / 2} y={y1 + 0} width={barW} height={h} fill={series[j].color} />
                  );
                })}
                {d.marker && <circle cx={cx} cy={padT + plotH + 6} r={2.5} className="fill-fg-muted" />}
                {i % labelEvery === 0 && (
                  <text x={cx} y={height - 4} textAnchor="middle" className="fill-fg-muted text-[10px]">
                    {d.label}
                  </text>
                )}
                {/* hit target: the whole band */}
                <rect x={padL + band * i} y={padT} width={band} height={plotH + 10} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
      )}
      {hover !== null && data[hover] && (
        <Tooltip x={padL + band * hover + band / 2} y={y(totals[hover])} width={width}>
          <div className="font-semibold">{data[hover].title ?? data[hover].label}</div>
          {series.length > 1
            ? series.map((s, j) => (
                <div key={s.name} className="flex items-center gap-1.5 text-fg-muted">
                  <span className="h-2 w-2 rounded-[2px]" style={{ background: s.color }} />
                  {s.name}: <span className="font-semibold text-fg tabular-nums">{data[hover].values[j]}</span>
                </div>
              ))
            : <div className="text-fg-muted">{valueLabel ? valueLabel(data[hover]) : data[hover].values[0]}</div>}
          {data[hover].marker && markerLabel && <div className="text-fg-muted">{markerLabel}</div>}
        </Tooltip>
      )}
    </div>
  );
}

/** Single-series line (0..1 domain) with a 10% area wash, crosshair + tooltip, and a ringed end-dot. */
export function LineChart({
  points,
  height = 160,
  format = (v: number) => `${Math.round(v * 100)}%`,
  labelEvery = 1,
  color = "var(--series-1)",
}: {
  points: { key: string; label: string; title?: string; value: number | null }[];
  height?: number;
  format?: (v: number) => string;
  labelEvery?: number;
  color?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const padL = 36;
  const padR = 44;
  const padB = 22;
  const padT = 10;
  const plotW = Math.max(0, width - padL - padR);
  const plotH = height - padB - padT;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const x = (i: number) => padL + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => padT + plotH - v * plotH;
  const valid = points.map((p, i) => ({ ...p, i })).filter((p) => p.value !== null) as { key: string; label: string; title?: string; value: number; i: number }[];
  const line = valid.map((p, k) => `${k ? "L" : "M"}${x(p.i)},${y(p.value)}`).join(" ");
  const area = valid.length ? `${line} L${x(valid[valid.length - 1].i)},${y(0)} L${x(valid[0].i)},${y(0)} Z` : "";
  const last = valid[valid.length - 1];

  const onMove = (e: React.PointerEvent) => {
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round(((px - padL) / Math.max(1, plotW)) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  return (
    <div ref={ref} className="relative select-none">
      {width > 0 && (
        <svg width={width} height={height} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Line chart">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={padL + plotW} y1={y(t)} y2={y(t)} stroke="var(--viz-grid)" strokeWidth={1} />
              <text x={padL - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-muted text-[10px] tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {area && <path d={area} fill={color} opacity={0.1} />}
          {line && <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text key={p.key} x={x(i)} y={height - 4} textAnchor="middle" className="fill-fg-muted text-[10px]">
                {p.label}
              </text>
            ) : null,
          )}
          {last && (
            <>
              <circle cx={x(last.i)} cy={y(last.value)} r={6} fill="var(--bg-elev)" />
              <circle cx={x(last.i)} cy={y(last.value)} r={4} fill={color} />
              <text x={x(last.i) + 9} y={y(last.value)} dy="0.32em" className="fill-fg text-[11px] font-semibold tabular-nums">
                {format(last.value)}
              </text>
            </>
          )}
          {hover !== null && points[hover]?.value !== null && (
            <>
              <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} stroke="var(--border)" strokeWidth={1} />
              <circle cx={x(hover)} cy={y(points[hover].value!)} r={6} fill="var(--bg-elev)" />
              <circle cx={x(hover)} cy={y(points[hover].value!)} r={4} fill={color} />
            </>
          )}
        </svg>
      )}
      {hover !== null && points[hover]?.value !== null && (
        <Tooltip x={x(hover)} y={y(points[hover].value!)} width={width}>
          <div className="font-semibold">{points[hover].title ?? points[hover].label}</div>
          <div className="text-fg-muted">
            Predicted recall: <span className="font-semibold text-fg tabular-nums">{format(points[hover].value!)}</span>
          </div>
        </Tooltip>
      )}
    </div>
  );
}

/** Horizontal bars with the value at the tip. Rows hover to show their hint. */
export function BarList({
  rows,
  max,
  format = (v: number) => v.toLocaleString("en-US"),
}: {
  rows: { key: string; label: string; value: number; hint?: string; color?: string; note?: string }[];
  max?: number;
  format?: (v: number) => string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.key} className="group relative">
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate">{r.label}</span>
            {r.note && <span className="shrink-0 text-xs text-fg-subtle">{r.note}</span>}
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 flex-1">
              <div
                className="h-full rounded-r-[4px] transition-[width] duration-500 group-hover:opacity-80"
                style={{ width: `${Math.max(r.value > 0 ? 1.5 : 0, (r.value / top) * 100)}%`, background: r.color ?? "var(--series-1)" }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums">{format(r.value)}</span>
          </div>
          {r.hint && (
            <div className="pointer-events-none absolute -top-1 left-0 z-10 hidden -translate-y-full rounded-lg border border-line-soft bg-elev px-2.5 py-1.5 text-xs text-fg-muted shadow-[var(--shadow)] group-hover:block">
              {r.hint}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** One whole split into ordered parts (e.g. topics per mastery level), with a legend. */
export function SegmentedBar({ parts }: { parts: { key: string; label: string; value: number; color: string }[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const visible = parts.filter((p) => p.value > 0);
  const h = parts.find((p) => p.key === hover);
  return (
    <div>
      <div className="relative">
        <div className="flex h-4 gap-[2px] overflow-hidden rounded-[4px]" onMouseLeave={() => setHover(null)}>
          {visible.map((p) => (
            <div
              key={p.key}
              onMouseEnter={() => setHover(p.key)}
              className={clsx("h-full transition-opacity", hover && hover !== p.key && "opacity-50")}
              style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
            />
          ))}
        </div>
        {h && (
          <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line-soft bg-elev px-2.5 py-1.5 text-xs shadow-[var(--shadow)]">
            <b>{h.label}</b>: {h.value} topic{h.value === 1 ? "" : "s"} ({Math.round((h.value / total) * 100)}%)
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-fg-muted">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} />
            {p.label} <b className="tabular-nums text-fg">{p.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Accessible table view of a chart's data (the non-visual / exact-values channel). */
export function TableView({ columns, rows }: { columns: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-fg-muted hover:text-fg">View as table</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-line-soft">
        <table className="w-full text-left tabular-nums">
          <thead className="sticky top-0 bg-soft">
            <tr>
              {columns.map((c) => (
                <th key={c} className="px-3 py-1.5 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line-soft">
                {r.map((c, j) => (
                  <td key={j} className="px-3 py-1.5">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
