import { NextResponse } from "next/server";

/**
 * Small in-memory fixed-window limiter for routes that spend provider budget.
 * Per server instance only; a shared store is needed for a hard global ceiling.
 */
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimited(req: Request, bucket: string, limit = 20, windowMs = 60_000): NextResponse | null {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    if (hits.size > 5000) hits.clear();
    hits.set(key, { count: 1, reset: now + windowMs });
    return null;
  }
  if (++entry.count <= limit) return null;
  const retry = Math.ceil((entry.reset - now) / 1000);
  return NextResponse.json(
    { ok: false, error: `Request limit reached. Try again in ${retry} seconds.` },
    { status: 429, headers: { "Retry-After": String(retry) } },
  );
}
