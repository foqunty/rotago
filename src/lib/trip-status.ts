/** Where a trip stands on a given day (Europe/Istanbul dates, YYYY-MM-DD). */
export type TripStatus = { kind: "soon"; daysLeft: number } | { kind: "now"; day: number } | { kind: "past" };

export function istanbulToday(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
}

export function tripStatus(startDate: string, days: number, today: string): TripStatus {
  const diff = Math.round((Date.parse(startDate + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 864e5);
  if (diff > 0) return { kind: "soon", daysLeft: diff };
  if (-diff < days) return { kind: "now", day: -diff + 1 };
  return { kind: "past" };
}

/** Sort key: trips under way first, then upcoming by nearest start, then finished ones (keeping list order). */
export function statusRank(s: TripStatus) {
  return s.kind === "now" ? -1 : s.kind === "soon" ? s.daysLeft : 1e6;
}
