import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash, safeEqual, validRecoverKey } from "@/lib/session";
import { hasFull } from "@/lib/packages";
import { limited } from "@/lib/ratelimit";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

/** Recovery link (/recover#tripId.key): moves that one paid plan to this browser. This browser's own identity and other plans stay as they are. */
export async function POST(req: Request) {
  const t = pick(await getLang());
  const blocked = limited(req, "recover", 10, 10 * 60_000, t("Çok fazla deneme. Birkaç dakika sonra tekrar dene.", "Too many tries. Try again in a few minutes."));
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  const id = typeof b?.trip === "string" && /^[0-9a-f-]{36}$/i.test(b.trip) ? b.trip : null;
  const trip = id ? await store.getTrip(id) : null;
  const owner = await getOrCreateOwnerHash();
  if (trip && safeEqual(trip.ownerHash, owner)) return NextResponse.json({ id: trip.id }); // already this browser's
  if (!trip || !hasFull(trip.packageId) || !validRecoverKey(trip.id, trip.ownerHash, b?.key) || !(await store.transferTrip(trip.id, trip.ownerHash, owner))) {
    return NextResponse.json({ error: t("Bu link geçersiz, daha önce kullanılmış ya da planın süresi dolmuş.", "This link is invalid, already used, or the plan has expired.") }, { status: 404 });
  }
  return NextResponse.json({ id: trip.id });
}
