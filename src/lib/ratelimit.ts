import "server-only";

// shortcut: in-memory per server instance, so on serverless each instance counts separately; move to Upstash/Supabase when traffic needs a shared limit.
const hits = new Map<string, number[]>();

/** Sliding window: true when this key may make another request now. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return { ok: false, retryAfter: Math.ceil((recent[0] + windowMs - now) / 1000) }; }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) hits.clear(); // bound memory under abuse
  return { ok: true, retryAfter: 0 };
}

/** Client address as set by the hosting proxy (Vercel sets x-forwarded-for). */
export const clientKey = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";

export function limited(req: Request, name: string, max: number, windowMs: number, message: string): Response | null {
  const r = allow(`${name}:${clientKey(req)}`, max, windowMs);
  return r.ok ? null : Response.json({ error: message }, { status: 429, headers: { "Retry-After": String(r.retryAfter) } });
}
