import type { Lang } from "./lang";
import type { Trip } from "./store";
import { chargeFor, hasCalendar, hasFull, studentPrice } from "./packages";

// A day with only a meal (no visit or evening stop) is not a planned day.
const hasStops = (d: { items: { kind: string }[] }) => d.items.some((i) => i.kind !== "meal");
export const plannedDays = (t: Trip) => t.plan.days.filter(hasStops).length;

/** The only shape a trip leaves the server in. Without a paid package only day 1 is included. */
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
    lockedDays: full ? [] : plan.days.slice(1).filter(hasStops).map((d) => ({ index: d.index, date: d.date, zone: d.zone, stops: d.items.length, preview: d.items.filter((it) => it.kind !== "meal").slice(0, 2).map((it) => it.name) })), // a teaser: names only, no times or notes
  };
}
export type TripView = ReturnType<typeof tripView> & { sandbox?: boolean; refundable?: { id: string; packageId: string; amountTRY: number; paidAt: string; requested?: boolean }[]; shared?: boolean; shareKey?: string };
