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

/** The raw owner token, only for the recovery link on the payment page (the page tells the buyer to keep it private). */
export async function getOwnerToken(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

/** Recovery link opened: this browser becomes the owner again, exactly as the lost cookie made it. */
export async function setOwnerToken(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
}

export async function clearOwner() {
  (await cookies()).delete(COOKIE);
}

export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
