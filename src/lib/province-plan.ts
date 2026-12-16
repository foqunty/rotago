// Trip plan for any province outside İstanbul, from OpenStreetMap places (weekly snapshot).
// Same Plan shape as the İstanbul engine, but nothing here is verified: no hours, no ticket prices, no local fares.
// The İstanbul engine (engine.ts) stays untouched; it needs reviewed places, zones and fares that only İstanbul has.
import { addDays, MEAL_ESTIMATE_TRY, toHHMM, toMin, weekdayOf } from "./engine";
import { km, travel } from "./local";
import { category } from "./taxonomy";
import type { Answers, Interest, Plan, PlanDay, PlanItem, Zone } from "./types";
import type { Lang } from "./lang";

export interface ProvincePlace { id: string; name: string; lat: number; lng: number; category: string; address?: string | null; website?: string | null; openingHours?: string | null }

// Interest → OSM categories (taxonomy.ts keys). Food is handled as meals, not stops.
export const INTEREST_CATS: Record<Interest, string[]> = {
  tarih: ["historic", "museum", "worship"],
  kultur: ["museum", "culturecentre", "theatre", "worship"],
  sanat: ["gallery", "museum", "theatre"],
  yemek: ["dessert"],
  eglence: ["cinema", "themepark", "escape", "bowling", "livemusic", "arcade"],
  doga: ["park", "nature", "lake", "beach", "picnic"],
  alisveris: ["mall"],
  fotograf: ["viewpoint", "historic"],
  manzara: ["viewpoint", "lake", "park"],
};
export const MEAL_CATS = ["local", "restaurant"];
export const activityCats = (a: Pick<Answers, "interests">) => [...new Set(a.interests.flatMap((i) => INTEREST_CATS[i]))];

const PACE = { relaxed: 3, normal: 4, packed: 5 };
const DAY_END = 22 * 60, FAR_KM = 12; // one leg; farther places wait for a day that starts near them
// OSM names that are only a kind ("Heykel", "Anıt", "view") tell a visitor nothing: never a stop.
const GENERIC = /^(anıt|heykel|büst|harabe(ler)?|kalıntı|view(point)?|manzara|seyir|park|cami(i)?|mescit|türbe|çeşme|mezarlık|kale|plaj|göl|gölet|piknik( alanı)?|mesire( alanı)?)$/i;
// Places with a website or listed hours are usually the notable ones: they count as 40% closer.
const weight = (p: ProvincePlace, d: number) => (p.website || p.openingHours ? d * 0.6 : d);

// "Kızılay Mh., Çankaya, Ankara" → "Çankaya"; OSM addresses end with district, province.
const districtOf = (p: ProvincePlace, city: string) => {
  const parts = (p.address ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return parts.length >= 2 && parts[parts.length - 1] === city ? parts[parts.length - 2] : null;
};
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

export function planProvince(places: ProvincePlace[], a: Answers, city: string, lang: Lang = "tr"): Plan {
  const tx = (tr: string, en: string) => (lang === "en" ? en : tr);
  const wanted = activityCats(a);
  const acts = places.filter((p) => wanted.includes(p.category) && !(a.skip ?? []).includes(p.id) && p.name.trim().length > 3 && !GENERIC.test(p.name.trim()));
  const meals = places.filter((p) => MEAL_CATS.includes(p.category));
  // Start from the province's busiest spot (the place with most others within 3 km): the old town, not a far-off district.
  const all = acts.length ? acts : places;
  const hub = all.map((p) => ({ p, n: all.filter((q) => km(p, q) <= 3).length })).sort((x, y) => y.n - x.n)[0]?.p;
  const base = hub ? { lat: hub.lat, lng: hub.lng } : { lat: median(places.map((p) => p.lat)), lng: median(places.map((p) => p.lng)) };
  const used = new Set<string>();
  const names: string[] = [];
  const nm = (p: ProvincePlace) => p.name.toLocaleLowerCase("tr").trim();
  // OSM often has a place twice (node + area, "Sera Gölü" and "Sera Gölü Tabiat Parkı").
  const seen = (p: ProvincePlace) => used.has(p.id) || names.some((n) => n === nm(p) || (Math.min(n.length, nm(p).length) >= 6 && (n.startsWith(nm(p)) || nm(p).startsWith(n))));
  const take = (p: ProvincePlace) => { used.add(p.id); names.push(nm(p)); };
  const mealCost = MEAL_ESTIMATE_TRY[a.foodLevel] * a.people;
  const label = (z: string) => z as Zone; // shortcut: province days carry a district name where İstanbul has a Zone; zoneLabel shows it as is

  const leg = (from: { lat: number; lng: number }, to: { lat: number; lng: number }): PlanItem["travel"] => {
    const d = km(from, to), tr = travel(d);
    return { mode: tr.mode === "walk" ? "walk" : a.transport, minutes: tr.minutes, km: Math.round(d * 1.3 * 10) / 10, costTotal: null };
  };
  const item = (kind: PlanItem["kind"], p: ProvincePlace, start: number, minutes: number, tr: PlanItem["travel"], reason: string, zone: string): PlanItem => ({
    kind, placeId: p.id, name: p.name, zone: label(zone), lat: p.lat, lng: p.lng, start: toHHMM(start), end: toHHMM(start + minutes), travel: tr,
    cost: kind === "meal"
      ? { perPerson: MEAL_ESTIMATE_TRY[a.foodLevel], total: mealCost, status: "tahmin", savingsTotal: 0, note: tx("Yemek tutarı fiyat seviyesine göre tahmindir, menü fiyatı değildir.", "Meal amount is an estimate by price level, not a menu price.") }
      : { perPerson: null, total: null, status: "bilinmiyor", savingsTotal: 0, note: tx("Giriş ücreti bilinmiyor; gitmeden kontrol et.", "Admission unknown; check before you go.") },
    hoursVerified: false, flags: [tx("Açılış saatleri doğrulanmadı", "Opening hours not verified")], reason,
  });
  const nearestMeal = (pos: { lat: number; lng: number }) =>
    meals.filter((p) => !seen(p)).map((p) => ({ p, d: km(pos, p) })).filter((x) => x.d <= 5).sort((x, y) => x.d - y.d)[0]?.p;

  const days: PlanDay[] = [];
  for (let i = 0; i < a.days; i++) {
    const date = addDays(a.startDate, i);
    const items: PlanItem[] = [], warnings: string[] = [];
    let pos = base, t = toMin(a.startTime), walked = 0, visits = 0, lunch = false, zone = city;
    const eat = (when: number, meal: "lunch" | "dinner") => {
      const what = meal === "lunch" ? tx("Öğle yemeği", "Lunch") : tx("Akşam yemeği", "Dinner");
      const m = nearestMeal(pos);
      if (!m) { warnings.push(tx(`${what} için yakında OpenStreetMap’te kayıtlı restoran yok.`, `No restaurant on OpenStreetMap nearby for ${meal}.`)); return; }
      const tr = leg(pos, m), start = Math.max(t + tr.minutes, when);
      if (start + 75 > DAY_END) return;
      items.push(item("meal", m, start, 75, tr, tx(`${what}: rotana yakın.`, `${what}: close to your route.`), zone));
      take(m); if (tr.mode === "walk") walked += tr.km; t = start + 75; pos = m;
    };
    // Interests take turns, so a "history + nature" day gets both, nearest first.
    for (let n = 0, idle = 0, reach = FAR_KM; visits < PACE[a.pace]; n++) {
      // Nothing nearby in any interest: the day's first stop may be a day trip away (up to 60 km); later stops stay near it.
      if (idle >= wanted.length) { if (visits || reach > FAR_KM) break; reach = 60; idle = 0; }
      const cat = wanted[n % wanted.length], c = category(cat)!;
      const best = acts.filter((p) => p.category === cat && !seen(p)).map((p) => ({ p, d: km(pos, p) })).filter((x) => x.d <= (visits ? FAR_KM : reach)).sort((x, y) => weight(x.p, x.d) - weight(y.p, y.d))[0];
      if (!best) { idle++; continue; }
      const tr = leg(pos, best.p), start = t + tr.minutes;
      if (start + c.minutes > DAY_END - 90) { idle++; continue; } // leave room for dinner
      idle = 0;
      if (!lunch && start >= 12 * 60) { lunch = true; eat(12 * 60 + 30, "lunch"); if (t > DAY_END - 90) break; continue; }
      if (!visits) zone = districtOf(best.p, city) ?? city;
      items.push(item(a.evening && start >= 19 * 60 ? "evening" : "visit", best.p, start, c.minutes, tr, tx(`İlgi alanına uyuyor: ${c.tr}.`, `Fits your interests: ${c.en}.`), zone));
      take(best.p); if (tr.mode === "walk") walked += tr.km; t = start + c.minutes; pos = best.p; visits++;
    }
    if (visits) { if (!lunch && t >= 12 * 60 && t <= 15 * 60 + 30) eat(t, "lunch"); eat(18 * 60 + 30, "dinner"); }
    else warnings.push(tx("Bu gün için ilgi alanlarına uyan, OpenStreetMap’te kayıtlı yeni bir yer kalmadı; serbest gün.", "No more places on OpenStreetMap match your interests for this day; it's a free day."));
    items.sort((x, y) => toMin(x.start) - toMin(y.start));
    days.push({ index: i, date, weekday: weekdayOf(date), zone: label(zone), items, walkedKm: Math.round(walked * 10) / 10, warnings });
  }

  // On day 1, not in adjustments: the free preview must say it too.
  days[0]?.warnings.unshift(tx(`${city} için yerler OpenStreetMap’ten geldi: açılış saatleri, giriş ücretleri ve ulaşım ücretleri doğrulanmadı. Gitmeden kontrol et.`, `Places in ${city} come from OpenStreetMap: opening hours, tickets and transport fares are not verified. Check before you go.`));
  const estimated = days.flatMap((d) => d.items).reduce((s, it) => s + (it.cost.total ?? 0), 0);
  const unknown = days.flatMap((d) => d.items).filter((it) => it.cost.status === "bilinmiyor").length;
  return {
    days,
    base: { ...base, label: city, zone: label(city), recommended: false },
    totals: { budgetTRY: a.budgetTRY, verifiedTRY: 0, estimatedTRY: estimated, unknownCount: unknown, savingsTRY: 0, transportTRY: 0, overBudget: estimated > a.budgetTRY },
    adjustments: [],
    museumCardNote: null,
  };
}
