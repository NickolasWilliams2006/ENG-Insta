import { describe, expect, it, vi } from "vitest";
import { ApiError, rateLimit } from "@/lib/api";

describe("rateLimit", () => {
  it("allows up to max calls per window, then returns 429, then resets", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    for (let i = 0; i < 3; i++) expect(() => rateLimit("t:user", 3, 60_000)).not.toThrow();
    try {
      rateLimit("t:user", 3, 60_000);
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).status).toBe(429);
    }
    expect(() => rateLimit("t:other", 3, 60_000)).not.toThrow(); // keys are independent
    vi.advanceTimersByTime(60_001);
    expect(() => rateLimit("t:user", 3, 60_000)).not.toThrow();
    vi.useRealTimers();
  });
});
