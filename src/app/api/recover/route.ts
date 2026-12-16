import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { hashOwner, safeEqual, setOwnerToken } from "@/lib/session";
import { limited } from "@/lib/ratelimit";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

/** Recovery link (/recover#token.tripId): the owner cookie comes back only if the token really owns that trip. */
export async function POST(req: Request) {
  const t = pick(await getLang());
  const blocked = limited(req, "recover", 10, 10 * 60_000, t("Çok fazla deneme. Birkaç dakika sonra tekrar dene.", "Too many tries. Try again in a few minutes."));
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  const token = typeof b?.token === "string" && /^[a-f0-9]{64}$/.test(b.token) ? b.token : null;
  const id = typeof b?.trip === "string" && /^[0-9a-f-]{36}$/i.test(b.trip) ? b.trip : null;
  const trip = token && id ? await store.getTrip(id) : null;
  if (!token || !trip || !safeEqual(trip.ownerHash, hashOwner(token))) return NextResponse.json({ error: t("Bu link geçersiz ya da planın süresi dolmuş.", "This link is invalid or the plan has expired.") }, { status: 404 });
  await setOwnerToken(token);
  return NextResponse.json({ id: trip.id });
}
