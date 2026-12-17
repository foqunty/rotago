import "server-only";

// shortcut: in-memory per server instance, so on serverless each instance counts separately; move to Upstash/Supabase when traffic needs a shared limit.
const hits = new Map<string, number[]>();

/** Sliding window: true when this key may make another request now. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfter: number } {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { hits.set(key, recent); return { ok: false, retryAfter: Math.ceil((recent[0] + windowMs - now) / 1000) }; }
  recent.push(now);
  hits.delete(key); // re-insert so Map order is "least recently used first"
  hits.set(key, recent);
  // Bound memory: drop the oldest keys (Map keeps insertion order), never reset everyone.
  if (hits.size > 10_000) for (const k of [...hits.keys()].slice(0, 1_000)) hits.delete(k);
  return { ok: true, retryAfter: 0 };
}

/** Client address set by the hosting proxy. Vercel writes x-real-ip itself, so a client cannot choose it; the last x-forwarded-for hop is the fallback. */
export const clientKey = (req: Request) =>
  req.headers.get("x-real-ip")?.trim() || (req.headers.get("x-forwarded-for") ?? "").split(",").pop()?.trim() || "local";

export function limited(req: Request, name: string, max: number, windowMs: number, message: string): Response | null {
  const r = allow(`${name}:${clientKey(req)}`, max, windowMs);
  return r.ok ? null : Response.json({ code: "ip", retryAt: new Date(Date.now() + r.retryAfter * 1000).toISOString(), error: message }, { status: 429, headers: { "Retry-After": String(r.retryAfter) } });
}
