import "server-only";
import crypto from "node:crypto";
import { safeEqual } from "./session";

/** Student price needs a school address: anything ending in .edu or .edu.xx (.edu.tr, .edu.au). Sedat's decision 17.12. */
export const isEdu = (v: unknown): v is string => typeof v === "string" && v.length <= 120 && /^[^\s@]+@([a-z0-9-]+\.)+edu(\.[a-z]{2})?$/i.test(v.trim());

// Never an empty key: a missing APP_SECRET would make student codes and proofs forgeable.
const sign = (s: string) => { const k = process.env.APP_SECRET; if (!k || k.length < 32) throw new Error("APP_SECRET is missing or too short"); return crypto.createHmac("sha256", k).update(s).digest("hex"); };
const CODE_MS = 15 * 60_000, PROOF_MS = 24 * 3600_000;

/** An 8-digit code and a token that proves it was issued for this address and this browser; nothing is stored, the address is not kept.
 * 8 digits (10^8) because anyone can ask a code for a made-up .edu address and guess it: with the per-IP and per-token limits that is out of reach in 15 minutes. */
export function issueCode(email: string, ownerHash: string, now = Date.now()) {
  const code = String(crypto.randomInt(0, 100_000_000)).padStart(8, "0"), exp = now + CODE_MS;
  return { code, token: `${exp}.${sign(`stu-code:${ownerHash}|${email.trim().toLowerCase()}|${code}|${exp}`)}` };
}
/** The token exactly as issueCode makes it (13-digit expiry, 64-hex MAC), or null: rate limits key on this mac, so no padded variant can reset them. */
export const tokenMac = (token: unknown) => (typeof token === "string" && /^\d{13}\.[a-f0-9]{64}$/.test(token) ? token.slice(14) : null);
export function checkCode(email: string, code: string, token: string, ownerHash: string, now = Date.now()) {
  if (!tokenMac(token)) return false;
  const [exp, mac] = token.split(".");
  return Number(exp) > now && !!mac && /^\d{8}$/.test(code) && safeEqual(mac, sign(`stu-code:${ownerHash}|${email.trim().toLowerCase()}|${code}|${exp}`));
}

/** After a right code: a proof tied to this browser's owner hash, so it can't be passed to another browser. */
export const issueProof = (ownerHash: string, now = Date.now()) => { const exp = now + PROOF_MS; return `${exp}.${sign(`stu-ok:${ownerHash}|${exp}`)}`; };
export function validProof(proof: unknown, ownerHash: string, now = Date.now()) {
  if (typeof proof !== "string") return false;
  const [exp, mac] = proof.split(".");
  return Number(exp) > now && !!mac && safeEqual(mac, sign(`stu-ok:${ownerHash}|${exp}`));
}
