import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "rg_owner";

function secret() {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) throw new Error("APP_SECRET is missing or too short");
  return s;
}

/** The guest owner token lives only in an httpOnly cookie; the database stores its HMAC. */
export const hashOwner = (token: string) => crypto.createHmac("sha256", secret()).update(token).digest("hex");

/** Recovery link for one paid plan: bound to the trip and its current owner, so it moves only that trip and dies once used. */
export const recoverKey = (tripId: string, ownerHash: string) => crypto.createHmac("sha256", secret()).update(`recover:${tripId}|${ownerHash}`).digest("hex").slice(0, 32);
export const validRecoverKey = (tripId: string, ownerHash: string, k: unknown) => typeof k === "string" && /^[a-f0-9]{32}$/.test(k) && safeEqual(k, recoverKey(tripId, ownerHash));

/** Group package: a read-only link to one plan. An HMAC of the trip id, so it needs no table and dies with the plan. */
export const shareKey = (tripId: string) => crypto.createHmac("sha256", secret()).update("share:" + tripId).digest("hex").slice(0, 32);
export const validShareKey = (tripId: string, k: string | null | undefined) => !!k && /^[a-f0-9]{32}$/.test(k) && safeEqual(k, shareKey(tripId));

export async function getOwnerHash(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? hashOwner(token) : null;
}

export async function getOrCreateOwnerHash(): Promise<string> {
  const jar = await cookies();
  let token = jar.get(COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) token = crypto.randomBytes(32).toString("hex");
  // Renewed on every plan or payment: 90 days from the latest one, matching how long plans are kept (privacy page).
  jar.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return hashOwner(token);
}

/** Google account: the owner token is derived from the verified Supabase user id, so every device signed in to it owns the same plans. */
export const accountToken = (userId: string) => crypto.createHmac("sha256", secret()).update("account:" + userId).digest("hex");
export async function setAccountOwner(userId: string): Promise<string> {
  const token = accountToken(userId);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  return hashOwner(token);
}
/** IP kept only as an HMAC in the sign-in log. */
export const hashIp = (ip: string | null) => (ip ? crypto.createHmac("sha256", secret()).update("ip:" + ip).digest("hex").slice(0, 32) : null);

export async function clearOwner() {
  (await cookies()).delete(COOKIE);
}

/** Same-site POST guard: the browser's Origin must be this host. A malformed or "null" Origin is refused, not a 500. */
export const sameOrigin = (req: Request) => {
  try { const o = req.headers.get("origin"); return !!o && new URL(o).host === new URL(req.url).host; } catch { return false; }
};

export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
