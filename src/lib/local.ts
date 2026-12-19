// "Bugün ne yapsak?" planner: picks real places (from OpenStreetMap) that fit the time, budget and company.
// Pure and deterministic for a given seed, so it runs in the browser and is easy to test.
import { category, CATEGORIES, type Who } from "./taxonomy";

export interface LocalPlace { id: string; name: string; lat: number; lng: number; category: string; categories?: string[]; openingHours?: string | null; wikidata?: string; website?: string | null; official?: { boxOffice: string | null } }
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
export interface LocalPlan { stops: LocalStop[]; usedMinutes: number[]; wants: string[]; dropped: string[]; missing: string[]; center: { lat: number; lng: number } | null }

export const TIME_OPTIONS = [
  { key: "tonight", minutes: 0, tr: "Bu akşam (23:00’e kadar)", en: "Tonight (until 23:00)" }, // minutes: from now, see tonightMinutes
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

/** "Bu akşam": from now until 23:00 Istanbul time (at least 15 minutes, so the label stays true). */
export function tonightMinutes(now = new Date()): number {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":").map(Number);
  if (h < 6) return 60; // after midnight "tonight" is over: one more hour at most
  return Math.max(15, 23 * 60 - (h * 60 + m));
}

/** The middle of where places are: the median point sits in the town centre, unlike the mean, which outliers (an airport road) pull away. */
export function centerOf(ps: { lat: number; lng: number }[]): { lat: number; lng: number } | null {
  if (!ps.length) return null;
  const mid = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  return { lat: mid(ps.map((p) => p.lat)), lng: mid(ps.map((p) => p.lng)) };
}

const rand = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

/** Surprise: categories that suit the company and budget, never culture unless the person asked for it. */
export function surprise(who: Who, budget: number, seed = 1, n = 4): string[] {
  const r = rand(seed);
  return CATEGORIES.filter((c) => c.group !== "stay" && c.group !== "culture" && c.cost <= budget && c.fits.includes(who))
    .map((c) => ({ k: c.key, s: r() }))
    .sort((a, b) => a.s - b.s).slice(0, n).map((x) => x.k);
}

// A proper meal fills you up: two in one short outing (kebab, then burgers) reads like a bot. Cafe and dessert still pair with one.
const MEALS = new Set(["restaurant", "breakfast", "burger", "pizza", "local", "international", "streetfood"]);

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
  const center = i.start ?? centerOf(i.places);
  const order = [...ok].sort((a, b) => Number(category(b)!.fits.includes(i.who)) - Number(category(a)!.fits.includes(i.who)));
  for (let day = 0; day < days; day++) {
    let here = i.start ?? center;
    let t = 0, idle = 0;
    for (let n = 0; here && idle < order.length; n++) {
      const cat = order[n % order.length];
      const c = category(cat)!;
      const first = !stops.length || stops[stops.length - 1].day !== day;
      // One meal per day for outings up to 6 hours; a longer day gets a second one at least 4 hours after the first.
      const meals = stops.filter((s) => s.day === day && MEALS.has(s.place.category));
      if (MEALS.has(cat) && meals.length && (i.minutes <= 360 || t - meals[meals.length - 1].startMin < 240)) { idle++; continue; }
      const from = here;
      // The nearest few by travel time; the first that fits the time left (and is open then) wins, not only the very nearest.
      const cands = pool.filter((p) => cats(p).includes(cat) && !used.has(p.id) && !used.has(p.name.toLocaleLowerCase("tr")))
        .map((p) => ({ p, d: km(from, p) }))
        .map(({ p, d }) => {
          const tr = !first || i.start ? travel(d) : { minutes: 0, mode: "walk" as const };
          const left = i.minutes - t - tr.minutes;
          // Only the day's first stop may be shortened (a 30-minute plan still gets one); later stops need their full time.
          const len = first ? Math.min(c.minutes, left) : c.minutes;
          const far = !first || i.start ? d > 25 : false;
          return { p, d, tr, len, ok: !far && len >= Math.min(15, c.minutes) && len <= left && (!i.open || i.open(p, day, t + tr.minutes, len, cat)) };
        }).filter((x) => x.ok);
      // No location given: start within 12 km of the centre when an open fit is there; otherwise (beaches 40 km out) the nearest is fine.
      const near = first && !i.start && cands.some((x) => x.d <= 12) ? cands.filter((x) => x.d <= 12) : cands;
      // A park with a Wikidata entry or website over a small neighbourhood one ("Çıksalın Parkı", friend's feedback); none known nearby: any park.
      const known = (x: (typeof near)[number]) => !!(x.p.wikidata || x.p.website);
      const fit = cat === "park" && near.some(known) ? near.filter(known) : near;
      const pick = fit.sort((a, b) => a.tr.minutes - b.tr.minutes || a.d - b.d)[0]; // equal travel (the first stop): nearest the centre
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
  // asked for but not in the plan: said, not hidden. A second meal left out on purpose (one meal per outing) is not "nothing found".
  const missing = ok.filter((k) => !stops.some((s) => s.place.category === k) && !(MEALS.has(k) && stops.some((s) => MEALS.has(s.place.category))));
  return { stops, usedMinutes, wants: ok, dropped, missing, center };
}
