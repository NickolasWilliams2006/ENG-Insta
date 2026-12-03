import clsx from "clsx";

/** Progress ring (0..1) with an optional centered label. Pure SVG, works in server components. */
export function Ring({
  value,
  size = 64,
  stroke = 6,
  label,
  sub,
  tone = "brand",
  className,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "brand" | "success" | "warning" | "danger" | "auto";
  className?: string;
}) {
  const v = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const t = tone === "auto" ? (v >= 0.75 ? "success" : v >= 0.45 ? "warning" : "danger") : tone;
  const color = { brand: "var(--brand)", success: "var(--success)", warning: "var(--warning)", danger: "var(--danger)" }[t];
  return (
    <div className={clsx("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      {(label !== undefined || sub !== undefined) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          {label !== undefined && <span className="font-bold tabular-nums" style={{ fontSize: size * 0.24 }}>{label}</span>}
          {sub !== undefined && <span className="mt-0.5 text-fg-muted" style={{ fontSize: Math.max(9, size * 0.13) }}>{sub}</span>}
        </div>
      )}
    </div>
  );
}
