// "Bugün ne yapsak?" planner: picks real places (from OpenStreetMap) that fit the time, budget and company.
// Pure and deterministic for a given seed, so it runs in the browser and is easy to test.
import { category, CATEGORIES, type Who } from "./taxonomy";

export interface LocalPlace { id: string; name: string; lat: number; lng: number; category: string; categories?: string[]; openingHours?: string | null; official?: { boxOffice: string | null } }
export interface LocalInput {
  places: LocalPlace[];
  wants: string[];            // chosen categories; empty = surprise me
  who: Who;
  budget: 0 | 1 | 2 | 3;      // highest price level the user accepts (estimate)
  minutes: number;            // time per day
  days?: 1 | 2;               // weekend = 2
  start?: { lat: number; lng: number } | null;
  seed?: number;
  /** Is the place open for this visit? day 0 = today, startMin = minutes into the plan. Missing = no hours check. */
  open?: (p: LocalPlace, day: number, startMin: number, minutes: number, cat?: string) => boolean;
}
export interface LocalStop { place: LocalPlace; day: number; startMin: number; minutes: number; travelMin: number; travel: "walk" | "ride"; km: number }
export interface LocalPlan { stops: LocalStop[]; usedMinutes: number[]; wants: string[]; dropped: string[] }

export const TIME_OPTIONS = [
  { key: "30m", minutes: 30, tr: "30 dakika", en: "30 minutes" },
  { key: "1h", minutes: 60, tr: "1 saat", en: "1 hour" },
  { key: "2h", minutes: 120, tr: "2 saat", en: "2 hours" },
  { key: "3h", minutes: 180, tr: "3 saat", en: "3 hours" },
  { key: "5h", minutes: 300, tr: "5 saat", en: "5 hours" },
  { key: "half", minutes: 270, tr: "Yarım gün", en: "Half a day" },
  { key: "day", minutes: 540, tr: "Tam gün", en: "Full day" },
  { key: "weekend", minutes: 540, days: 2, tr: "Hafta sonu", en: "Weekend" },
] as const;

export const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
/** Straight line × 1.3 for streets. Walk at 4.5 km/h up to 2 km, otherwise a ride at ~20 km/h plus 8 min to get one. Both are estimates. */
export function travel(d: number): { minutes: number; mode: "walk" | "ride" } {
  const street = d * 1.3;
  return street <= 2 ? { minutes: Math.round((street / 4.5) * 60), mode: "walk" } : { minutes: Math.round((street / 20) * 60) + 8, mode: "ride" };
}

const rand = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

/** Surprise: categories that suit the company and budget, never culture unless the person asked for it. */
export function surprise(who: Who, budget: number, seed = 1, n = 4): string[] {
  const r = rand(seed);
  return CATEGORIES.filter((c) => c.group !== "stay" && c.group !== "culture" && c.cost <= budget && c.fits.includes(who))
    .map((c) => ({ k: c.key, s: r() }))
    .sort((a, b) => a.s - b.s).slice(0, n).map((x) => x.k);
}

export function planLocal(i: LocalInput): LocalPlan {
  const wants = (i.wants.length ? i.wants : surprise(i.who, i.budget, i.seed)).filter((k) => category(k) && category(k)!.group !== "stay");
  const dropped = wants.filter((k) => category(k)!.cost > i.budget); // over budget: said out loud, not silently swapped
  const ok = wants.filter((k) => !dropped.includes(k));
  // Only what was asked for: a person who didn't pick museums gets no museums, even one that is also a historic site.
  // A place in several categories counts for each, so a cheap pizzeria stays in when "restaurant" is also ticked.
  const cats = (p: LocalPlace) => p.categories ?? [p.category];
  const pool = i.places.filter((p) => cats(p).some((k) => ok.includes(k)) && !(cats(p).includes("museum") && !ok.includes("museum")));
  const used = new Set<string>();
  const stops: LocalStop[] = [];
  const usedMinutes: number[] = [];
  const days = i.days ?? 1;
  // Company decides the order: what suits them best comes first.
  const order = [...ok].sort((a, b) => Number(category(b)!.fits.includes(i.who)) - Number(category(a)!.fits.includes(i.who)));
  for (let day = 0; day < days; day++) {
    let here = i.start ?? (pool.length ? { lat: pool.reduce((s, p) => s + p.lat, 0) / pool.length, lng: pool.reduce((s, p) => s + p.lng, 0) / pool.length } : null);
    let t = 0, idle = 0;
    for (let n = 0; here && idle < order.length; n++) {
      const cat = order[n % order.length];
      const c = category(cat)!;
      const first = !stops.length || stops[stops.length - 1].day !== day;
      const from = here;
      // The nearest few by travel time; the first that fits the time left (and is open then) wins, not only the very nearest.
      const pick = pool.filter((p) => cats(p).includes(cat) && !used.has(p.id) && !used.has(p.name.toLocaleLowerCase("tr")))
        .map((p) => ({ p, d: km(from, p) }))
        .map(({ p, d }) => {
          const tr = !first || i.start ? travel(d) : { minutes: 0, mode: "walk" as const };
          const left = i.minutes - t - tr.minutes;
          // Only the day's first stop may be shortened (a 30-minute plan still gets one); later stops need their full time.
          const len = first ? Math.min(c.minutes, left) : c.minutes;
          const far = (!first || i.start) && d > 25; // the area's average point isn't a real place to measure from
          return { p, d, tr, len, ok: !far && len >= Math.min(15, c.minutes) && len <= left && (!i.open || i.open(p, day, t + tr.minutes, len, cat)) };
        }).filter((x) => x.ok).sort((a, b) => a.tr.minutes - b.tr.minutes)[0];
      if (!pick) { idle++; continue; }
      const { tr, len } = pick, best = { p: { ...pick.p, category: cat }, d: pick.d };
      idle = 0;
      used.add(best.p.id); used.add(best.p.name.toLocaleLowerCase("tr")); // OSM often has the same place twice (node + area)
      stops.push({ place: best.p, day, startMin: t + tr.minutes, minutes: len, travelMin: tr.minutes, travel: tr.mode, km: Math.round(best.d * 10) / 10 });
      t += tr.minutes + len;
      here = best.p;
    }
    usedMinutes.push(t);
  }
  return { stops, usedMinutes, wants: ok, dropped };
}
