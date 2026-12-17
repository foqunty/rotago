import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOwnerHash, hashIp, setAccountOwner } from "@/lib/session";
import { googleLoginReady, verifyGoogleUser } from "@/lib/google-auth";
import { limited } from "@/lib/ratelimit";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

/** POST {accessToken}: sign in (or sign up) with Google. This browser's plans move to the account, and the account's plans come back here. */
export async function POST(req: Request) {
  const t = pick(await getLang());
  if (!googleLoginReady()) return NextResponse.json({ error: t("Google ile giriş henüz açık değil.", "Google sign-in isn’t available yet.") }, { status: 503 });
  const blocked = limited(req, "auth-google", 10, 10 * 60_000, t("Çok fazla giriş denemesi. Birkaç dakika sonra tekrar dene.", "Too many sign-in attempts. Try again in a few minutes."));
  if (blocked) return blocked;
  // Login CSRF: another site must not sign this browser in to its own account (this browser's plans would move there).
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host || !req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: t("İstek reddedildi.", "Request refused.") }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const user = typeof body?.accessToken === "string" ? await verifyGoogleUser(body.accessToken).catch(() => null) : null;
  if (!user) return NextResponse.json({ error: t("Google girişi doğrulanamadı. Tekrar dene.", "Couldn’t verify the Google sign-in. Try again.") }, { status: 401 });
  const guest = await getOwnerHash();
  const owner = await setAccountOwner(user.id);
  // Plans made as a guest in this browser join the account (each moves only if it is still this browser's).
  if (guest && guest !== owner) for (const id of await store.ownerTrips(guest)) await store.transferTrip(id, guest, owner);
  await store.addAuthLog({ at: new Date().toISOString(), userId: user.id, ownerHash: owner, event: user.isNew ? "signup" : "login", ipHash: hashIp(ip(req)), userAgent: req.headers.get("user-agent")?.slice(0, 160) ?? null });
  const trips = await store.ownerTrips(owner);
  return NextResponse.json({ email: user.email, trips }, { headers: { "Cache-Control": "private, no-store" } });
}
