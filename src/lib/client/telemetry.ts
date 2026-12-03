"use client";

/**
 * Batched engagement events (impressions, dwell, skips, shares). Flushed every 10 s
 * and on page hide with sendBeacon so nothing is lost when the tab closes.
 */
type Kind = "impression" | "dwell" | "skip" | "reveal" | "hint" | "open" | "share";
interface Ev {
  postId: string;
  kind: Kind;
  value: number;
  feedSession?: string;
}

let queue: Ev[] = [];
let activeMs = 0;
let lastTick = 0;
let started = false;
export const feedSession = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());

function payload() {
  const body = JSON.stringify({ events: queue.slice(0, 100), tzOffset: new Date().getTimezoneOffset(), activeMs: Math.min(600_000, Math.round(activeMs)) });
  queue = queue.slice(100);
  activeMs = 0;
  return body;
}

export function flush(beacon = false) {
  if (!queue.length && activeMs < 5000) return;
  const body = payload();
  if (beacon && navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
  else fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  lastTick = performance.now();
  // Active time counts only while the tab is visible and the user interacted recently.
  let lastInput = performance.now();
  const bump = () => (lastInput = performance.now());
  ["pointerdown", "keydown", "scroll", "wheel", "touchstart"].forEach((e) => window.addEventListener(e, bump, { passive: true }));
  setInterval(() => {
    const now = performance.now();
    if (document.visibilityState === "visible" && now - lastInput < 60_000) activeMs += now - lastTick;
    lastTick = now;
  }, 1000);
  setInterval(() => flush(), 10_000);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush(true));
  window.addEventListener("pagehide", () => flush(true));
}

export function track(postId: string, kind: Kind, value = 0) {
  start();
  queue.push({ postId, kind, value: Math.round(value), feedSession });
  if (queue.length >= 40) flush();
}
