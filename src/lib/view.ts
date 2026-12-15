import type { Lang } from "./lang";
import type { Trip } from "./store";
import { hasCalendar, hasFull } from "./packages";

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
    lockedDays: full ? [] : plan.days.slice(1).map((d) => ({ index: d.index, date: d.date, zone: d.zone, stops: d.items.length })),
  };
}
export type TripView = ReturnType<typeof tripView>;
