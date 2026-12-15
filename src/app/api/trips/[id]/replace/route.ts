import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import { generatePlan } from "@/lib/engine";
import { getFares, getPlaces } from "@/lib/data";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { tripView } from "@/lib/view";

/** Swap a stop: the place is skipped and the whole plan is rebuilt, so times, travel and budget stay consistent. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = pick(await getLang());
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: t("Bulunamadı.", "Not found.") }, { status: 404 });
  const body = await req.json().catch(() => null);
  const prev = trip.answers.skip ?? [];
  let skip: string[];
  if (body?.undo === true) {
    // Undo the last swap: the place comes back and the plan is rebuilt as before.
    if (!prev.length) return NextResponse.json({ error: t("Geri alınacak değişiklik yok.", "Nothing to undo.") }, { status: 400 });
    skip = prev.slice(0, -1);
  } else {
    const placeId = typeof body?.placeId === "string" ? body.placeId : "";
    // Only stops the user can see: locked days stay behind the paywall.
    const visible = tripView(trip).days.flatMap((d) => d.items).filter((it) => it.kind !== "meal").map((it) => it.placeId);
    if (!visible.includes(placeId)) return NextResponse.json({ error: t("Bu durak planında yok.", "This stop isn’t in your plan.") }, { status: 400 });
    skip = [...prev, placeId];
    if (skip.length > 10) return NextResponse.json({ error: t("En fazla 10 durak değiştirebilirsin.", "You can swap at most 10 stops.") }, { status: 400 });
  }
  // mustSee stays as is: skipped places are filtered out before must-see rules apply, so undo restores everything.
  const answers = { ...trip.answers, skip };
  const places = getPlaces();
  const zones = trip.plan.days.map((d) => d.zone);
  const next = { ...trip, answers, plan: generatePlan(places, answers, getFares(), "tr", zones), planEn: generatePlan(places, answers, getFares(), "en", zones) };
  await store.updatePlan(id, answers, next.plan, next.planEn);
  const fresh = await store.getTrip(id);
  return NextResponse.json(tripView(fresh ?? next, await getLang()), { headers: { "Cache-Control": "private, no-store" } });
}
