import type { Trip } from "./store";
import { hasCalendar, hasFull } from "./packages";

/** The only shape a trip leaves the server in. Without a paid package only day 1 is included. */
export function tripView(t: Trip) {
  const full = hasFull(t.packageId);
  return {
    id: t.id,
    createdAt: t.createdAt,
    answers: t.answers,
    unlocked: full,
    calendar: hasCalendar(t.packageId),
    packageId: t.packageId,
    base: t.plan.base,
    totals: full ? t.plan.totals : null,
    // Both describe locked days (dropped stops, whole-trip savings), so they stay behind the paywall.
    adjustments: full ? t.plan.adjustments : [],
    museumCardNote: full ? t.plan.museumCardNote : null,
    days: full ? t.plan.days : t.plan.days.slice(0, 1),
    lockedDays: full ? [] : t.plan.days.slice(1).map((d) => ({ index: d.index, date: d.date, zone: d.zone, stops: d.items.length })),
  };
}
export type TripView = ReturnType<typeof tripView>;
