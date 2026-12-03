import { NextResponse } from "next/server";
import type { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response | unknown>;

/** Wraps a route handler: JSON-serializes results and maps errors to HTTP responses. */
export function route<C = unknown>(handler: Handler<C>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      const result = await handler(req, ctx);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json(
          { error: err.message, details: err.details },
          { status: err.status },
        );
      }
      // next/navigation redirect()/notFound() throw special errors that must propagate
      if (err && typeof err === "object" && "digest" in err) throw err;
      console.error("[api]", err);
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}

export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(
      400,
      result.error.issues[0]?.message ?? "Invalid request",
      result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    );
  }
  return result.data;
}

export function parseQuery<T extends z.ZodType>(req: Request, schema: T): z.infer<T> {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const result = schema.safeParse(params);
  if (!result.success) throw new ApiError(400, "Invalid query", result.error.issues);
  return result.data;
}

export const newId = () => crypto.randomUUID();

// ---- Rate limiting ---------------------------------------------------------------------
// Fixed-window counters kept in memory: enough for a single server. Behind a load balancer,
// move these counters to Redis (same call sites).
const windows = new Map<string, { count: number; resetAt: number }>();

/** Throws 429 once `key` has been used more than `max` times within `windowMs`. */
export function rateLimit(key: string, max: number, windowMs: number): void {
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    if (windows.size > 50_000) for (const [k, v] of windows) if (v.resetAt <= now) windows.delete(k);
    return;
  }
  if (++w.count > max) {
    const secs = Math.ceil((w.resetAt - now) / 1000);
    throw new ApiError(429, `You're going a bit fast — try again in ${secs < 90 ? `${secs}s` : `${Math.ceil(secs / 60)} min`}.`);
  }
}

/** Client IP for anonymous limits (first X-Forwarded-For hop when behind a proxy). */
export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
