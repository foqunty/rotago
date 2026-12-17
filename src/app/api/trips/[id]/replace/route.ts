import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import { plansFor } from "@/lib/plan-for";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, shareKey } from "@/lib/session";
import { plannedDays, tripView } from "@/lib/view";
import { isSandbox } from "@/lib/iyzico";
import { hasFull, hasGroup, packagePrice, studentPrice } from "@/lib/packages";
import { limited } from "@/lib/ratelimit";
import { refundable } from "@/lib/settle";
import type { Zone } from "@/lib/labels";
import type { Trip } from "@/lib/store";
import { haversineKm } from "@/lib/engine";

type Candidate = { id: string; name: string; day: number; km: number | null; skip: string[] };
/** Up to 3 places that can take a stop's place, only from days this buyer can see; the stop itself goes last in skip, so undo's "expect" still names it. */
async function candidates(trip: Trip, prev: string[], placeId: string, at: Date, zones: Zone[]): Promise<Candidate[]> {
  // New = not on the days the buyer already sees; a stop pulled in from a locked day is what a plain swap shows too.
  const old = new Set(tripView(trip).days.flatMap((d) => d.items.map((it) => it.placeId)));
  const gone = trip.plan.days.flatMap((d) => d.items).find((it) => it.placeId === placeId);
  const out: Candidate[] = [];
  for (let i = 0; i < 3; i++) {
    const skip = [...prev, ...out.map((c) => c.id), placeId];
    if (skip.length > 10) break;
    const answers = { ...trip.answers, skip };
    const view = tripView({ ...trip, answers, ...(await plansFor(answers, at, zones)) });
    const day = view.days.findIndex((d) => d.items.some((it) => it.kind !== "meal" && !old.has(it.placeId)));
    const fresh = view.days[day]?.items.find((it) => it.kind !== "meal" && !old.has(it.placeId));
    if (!fresh) break;
    out.push({ id: fresh.placeId, name: fresh.name, day: day + 1, km: gone ? Math.round(haversineKm(gone, fresh) * 10) / 10 : null, skip });
  }
  return out;
}

/** Swap a stop: the place is skipped and the whole plan is rebuilt, so times, travel and budget stay consistent. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = pick(await getLang());
  const blocked = limited(req, "replace", 60, 10 * 60_000, t("Çok sık değişiklik yaptın. Birkaç dakika sonra tekrar dene.", "Too many changes. Try again in a few minutes."));
  if (blocked) return blocked;
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: t("Bulunamadı.", "Not found.") }, { status: 404 });
  // The price is fixed when the payment page opens; a swap now could change it under the buyer (Codex: 140 TL paid for a 100 TL plan).
  // shortcut: a swap already past this check when Pay is pressed can still land; a plan revision on the order would close that.
  if (await store.activeCheckout(trip.id)) {
    return NextResponse.json({ error: t("Ödeme sayfan açıkken plan değiştirilemez. Ödemeyi tamamla ya da en geç 30 dakika sonra tekrar dene.", "Your plan can’t change while a payment page is open. Finish paying, or try again within 30 minutes.") }, { status: 409 });
  }
  const body = await req.json().catch(() => null);
  const prev = trip.answers.skip ?? [];
  const steps = trip.answers.skipSteps ?? prev.map((_, i) => i + 1); // older trips: every swap skipped one place
  const zones = trip.plan.days.map((d) => d.zone);
  const at = new Date(trip.createdAt); // rebuild against the clock the plan was made with, so a swap never drops stops already in the past
  let skip: string[];
  if (body?.undo === true) {
    // Undo the last swap: the place comes back and the plan is rebuilt as before.
    if (!prev.length) return NextResponse.json({ error: t("Geri alınacak değişiklik yok.", "Nothing to undo.") }, { status: 400 });
    if (typeof body.expect === "string" && body.expect !== prev.at(-1)) return NextResponse.json({ error: t("Plan başka bir sekmede değişti; sayfayı yenileyip tekrar dene.", "The plan changed in another tab; reload and try again.") }, { status: 409 });
    skip = prev.slice(0, steps.at(-2) ?? 0);
  } else {
    const placeId = typeof body?.placeId === "string" ? body.placeId : "";
    // Only stops the user can see: locked days stay behind the paywall.
    const visible = tripView(trip).days.flatMap((d) => d.items).filter((it) => it.kind !== "meal").map((it) => it.placeId);
    if (!visible.includes(placeId)) return NextResponse.json({ error: t("Bu durak planında yok.", "This stop isn’t in your plan.") }, { status: 400 });
    skip = [...prev, placeId];
    if (body?.list === true || typeof body?.target === "string") {
      // Candidates: each is what the planner puts in when the stop (and the candidates before it) are skipped, so any choice fits the plan.
      let found: Candidate[];
      try { found = await candidates(trip, prev, placeId, at, zones); }
      catch { return NextResponse.json({ error: t("Bu ilin yer verisine şu an ulaşılamadı. Birazdan tekrar dene.", "This province's place data is unavailable right now. Try again shortly.") }, { status: 503 }); }
      if (body.list === true) return NextResponse.json({ candidates: found.map(({ id, name, day, km }) => ({ id, name, day, km })) }, { headers: { "Cache-Control": "private, no-store" } });
      const pick = found.find((c) => c.id === body.target);
      if (!pick) return NextResponse.json({ error: t("Bu seçenek artık uygun değil; listeyi yenile.", "That option no longer fits; refresh the list.") }, { status: 409 });
      skip = pick.skip;
    }
    if (skip.length > 10) return NextResponse.json({ error: t("En fazla 10 durak değiştirebilirsin.", "You can swap at most 10 stops.") }, { status: 400 });
  }
  // mustSee stays as is: skipped places are filtered out before must-see rules apply, so undo restores everything.
  const answers = { ...trip.answers, skip, skipSteps: body?.undo === true ? steps.slice(0, -1) : [...steps, skip.length] };
  let plans;
  try { plans = await plansFor(answers, at, zones); }
  catch { return NextResponse.json({ error: t("Bu ilin yer verisine şu an ulaşılamadı. Birazdan tekrar dene.", "This province's place data is unavailable right now. Try again shortly.") }, { status: 503 }); }
  // A swap never leaves the whole trip without a stop: the saved plan stays as it was.
  if (!plans.plan.days.some((d) => d.items.some((it) => it.kind !== "meal"))) {
    return NextResponse.json({ error: t("Bunun yerine konacak başka yer kalmadı; bu durak kalsın ya da geri al.", "There's nothing left to put in its place; keep this stop or undo.") }, { status: 422 });
  }
  const next = { ...trip, answers, ...plans };
  // After payment the plan may not grow past the days that were paid for (price depends on days with stops).
  if (hasFull(trip.packageId) && packagePrice(trip.packageId!, plannedDays(next), studentPrice(trip.answers)) > await store.paidTotal(trip.id)) {
    return NextResponse.json({ error: t("Bu değişiklik planı ödediğin gün sayısının üstüne çıkarıyor; başka bir durak dene.", "This change would add days beyond what you paid for; try another stop.") }, { status: 409 });
  }
  // Conditional write: if a payment or another swap landed after we read the trip, nothing is saved and the user retries on the fresh state.
  if (!(await store.updatePlan(id, answers, next.plan, next.planEn, trip.packageId, trip.answers))) {
    return NextResponse.json({ error: t("Planın bu sırada güncellendi; sayfayı yenileyip tekrar dene.", "Your plan changed meanwhile; reload and try again.") }, { status: 409 });
  }
  const fresh = await store.getTrip(id);
  return NextResponse.json({ ...tripView(fresh ?? next, await getLang()), sandbox: isSandbox(), refundable: await refundable(id), ...(hasGroup((fresh ?? next).packageId) ? { shareKey: shareKey(id) } : {}) }, // the Group share button stays after a swap // same shape as GET: the refund lines stay after a swap
    { headers: { "Cache-Control": "private, no-store" } });
}
