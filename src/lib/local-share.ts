import { CATEGORIES, GROUPS, type Group, type Who } from "./taxonomy";
import { TIME_OPTIONS } from "./local";
import { isProvince } from "./provinces";

export type TimeKey = (typeof TIME_OPTIONS)[number]["key"];
export interface LocalChoices { city: string; district: string; who: Who; group: Group; wants: string[]; budget: 0 | 1 | 2 | 3; time: TimeKey; seed?: number }
const WHO: Who[] = ["solo", "friends", "couple", "family", "group"];

/** The choices as a link a friend can open: never the location (only a city and district). */
export function shareQuery(c: LocalChoices): string {
  const q = new URLSearchParams({ city: c.city, who: c.who, group: c.group, budget: String(c.budget), time: c.time, go: "1" });
  if (c.district.trim()) q.set("district", c.district.trim());
  if (c.wants.length) q.set("cats", c.wants.join(","));
  if (c.seed != null) q.set("seed", String(c.seed));
  return q.toString();
}

/** Reads a shared link; anything unknown is dropped, so a hand-edited URL can't put odd values in the form. */
export function readShare(sp: Record<string, string | undefined>): Partial<LocalChoices> & { go: boolean } {
  const out: Partial<LocalChoices> & { go: boolean } = { go: sp.go === "1" };
  if (sp.city && isProvince(sp.city)) out.city = sp.city;
  if (sp.district) out.district = sp.district.slice(0, 40);
  if (WHO.includes(sp.who as Who)) out.who = sp.who as Who;
  if (GROUPS.some((g) => g.key === sp.group)) out.group = sp.group as Group;
  if (sp.budget && /^[0-3]$/.test(sp.budget)) out.budget = Number(sp.budget) as 0 | 1 | 2 | 3;
  if (TIME_OPTIONS.some((o) => o.key === sp.time)) out.time = sp.time as TimeKey;
  if (sp.cats) out.wants = [...new Set(sp.cats.split(",").filter((k) => CATEGORIES.some((c) => c.key === k)))].slice(0, 12);
  if (sp.seed && /^\d{1,9}$/.test(sp.seed)) out.seed = Number(sp.seed);
  return out;
}

/** Google Maps links for a day's stops in order. Phones take only 3 stops between start and end, so a longer day becomes
 * consecutive links that share their end points (5 stops each): no stop is ever dropped. */
export function routeUrls(stops: { lat: number; lng: number }[], walking: boolean): string[] {
  const at = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`;
  const out: string[] = [];
  for (let i = 0; i < stops.length - 1; i += 4) {
    const leg = stops.slice(i, i + 5);
    const q = new URLSearchParams({ api: "1", origin: at(leg[0]), destination: at(leg.at(-1)!), travelmode: walking ? "walking" : "driving" });
    if (leg.length > 2) q.set("waypoints", leg.slice(1, -1).map(at).join("|"));
    out.push(`https://www.google.com/maps/dir/?${q}`);
  }
  return out;
}

const DAY_TR: Record<string, string> = { Mo: "Pzt", Tu: "Sal", We: "Çar", Th: "Per", Fr: "Cum", Sa: "Cmt", Su: "Paz", PH: "resmî tatil", off: "kapalı" };
/** OSM hours for Turkish readers: "Mo-Su 08:30-17:30" → "Her gün 08:30-17:30", "Tu-Su" → "Sal–Paz". English keeps OSM's own codes. */
export const hoursText = (oh: string, lang: "tr" | "en") =>
  lang === "en" ? oh : oh.replace(/\bMo-Su\b/g, "Her gün").replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, (d) => DAY_TR[d]).replace(/([A-ZÇ][a-zçğışöü]{2})-([A-ZÇ])/g, "$1–$2");
