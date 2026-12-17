import type { Lang } from "./lang";
import type { Trip } from "./store";
import type { PlanItem } from "./types";
import { chargeFor, hasCalendar, hasFull, studentPrice } from "./packages";

// A day with only a meal (no visit or evening stop) is not a planned day.
const hasStops = (d: { items: { kind: string }[] }) => d.items.some((i) => i.kind !== "meal");
export const plannedDays = (t: Trip) => t.plan.days.filter(hasStops).length;

/** The only shape a trip leaves the server in. Without a paid package only day 1 is included. */
// The day teaser: two stops of different kinds; sights first, then mosques, cafés last (İzmir's first two were often both mosques).
const FOOD = ["cafe", "dessert", "restaurant", "burger", "pizza", "streetfood", "local", "breakfast", "international"];
const rank = (it: PlanItem) => (FOOD.includes(it.category ?? "") ? 2 : it.category === "worship" ? 1 : 0);
export function teaser(items: PlanItem[]) {
  const visits = items.filter((it) => it.kind !== "meal").sort((a, b) => rank(a) - rank(b));
  const firsts = visits.filter((it, i) => !it.category || visits.findIndex((x) => x.category === it.category) === i);
  return [...firsts, ...visits.filter((it) => !firsts.includes(it))].slice(0, 2).map((it) => it.name);
}

export function tripView(t: Trip, lang: Lang = "tr") {
  const full = hasFull(t.packageId);
  const plan = lang === "en" && t.planEn ? t.planEn : t.plan;
  return {
    id: t.id,
    createdAt: t.createdAt,
    answers: t.answers,
    unlocked: full,
    calendar: hasCalendar(t.packageId),
    packageId: t.packageId,
    base: plan.base,
    totals: full ? plan.totals : null,
    // Both describe locked days (dropped stops, whole-trip savings), so they stay behind the paywall.
    adjustments: full ? plan.adjustments : [],
    museumCardNote: full ? plan.museumCardNote : null,
    days: full ? plan.days : plan.days.slice(0, 1),
    // Days the catalogue couldn't fill are never sold: they are listed apart and left out of the paywall.
    prices: { tam: chargeFor("tam", plannedDays(t), t.packageId, studentPrice(t.answers)), "tam-takvim": chargeFor("tam-takvim", plannedDays(t), t.packageId, studentPrice(t.answers)) },
    plannedDays: plannedDays(t),
    // Counts only (no names), so the paywall can say what the whole plan is built on before paying.
    proof: ((stops) => ({ stops: stops.length, verified: stops.filter((it) => it.hoursVerified).length }))(plan.days.flatMap((d) => d.items.filter((it) => it.kind !== "meal"))),
    emptyDays: plan.days.filter((d) => !hasStops(d)).map((d) => d.index),
    // What the locked days hold, as totals only (no names, times or order), so the buyer sees the size of what they pay for.
    lockedSum: full ? null : ((items) => ({ km: Math.round(items.reduce((s, it) => s + (it.travel?.km ?? 0), 0) * 10) / 10, travelMin: items.reduce((s, it) => s + (it.travel?.minutes ?? 0), 0), knownTRY: items.reduce((s, it) => s + (it.cost?.total ?? 0) + (it.travel?.costTotal ?? 0), 0), unknown: items.filter((it) => it.kind !== "meal" && it.cost?.total == null).length }))(plan.days.slice(1).filter(hasStops).flatMap((d) => d.items)),
    lockedDays: full ? [] : plan.days.slice(1).filter(hasStops).map((d) => ({ index: d.index, date: d.date, zone: d.zone, stops: d.items.length, preview: teaser(d.items) })), // a teaser: names only, no times or notes
  };
}
export type TripView = ReturnType<typeof tripView> & { sandbox?: boolean; refundable?: { id: string; packageId: string; amountTRY: number; paidAt: string; requested?: boolean }[]; shared?: boolean; shareKey?: string; recoverKey?: string };
