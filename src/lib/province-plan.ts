// Trip plan for any province outside İstanbul, from OpenStreetMap places (weekly snapshot).
// Same Plan shape as the İstanbul engine, but nothing here is verified: no hours, no ticket prices, no local fares.
// The İstanbul engine (engine.ts) stays untouched; it needs reviewed places, zones and fares that only İstanbul has.
import { addDays, MEAL_ESTIMATE_TRY, toHHMM, toMin, weekdayOf } from "./engine";
import { km } from "./local";
import { category } from "./taxonomy";
import type { Answers, Interest, Plan, PlanDay, PlanItem, Zone } from "./types";
import { interestLabel, type Lang } from "./lang";
import fares from "../data/province-fares.json";

// City bus single rides (card fare) seen on the official page; a province not listed has no known fare.
const FARES = fares.cities as Record<string, { card: string | null; busFullTRY: number; busStudentTRY: number | null; source: string; fareDate: string | null }>;

/** A state museum or site matched to its muze.gov.tr page: openingHours then holds the official hours. */
export interface OfficialSite { name: string; source: string; checkedAt: string; boxOffice: string | null; priceEUR: number | null; free: boolean | null; museumCard: boolean | null; priceTRYCitizen?: number | null; cardCheckedAt?: string }
export interface ProvincePlace { id: string; name: string; nameEn?: string; wikidata?: string; lat: number; lng: number; category: string; fastFood?: boolean; amusement?: boolean; address?: string | null; website?: string | null; openingHours?: string | null; official?: OfficialSite }

// Interest → OSM categories (taxonomy.ts keys). Food is handled as meals, not stops.
export const INTEREST_CATS: Record<Interest, string[]> = {
  tarih: ["historic", "museum", "worship"],
  kultur: ["museum", "culturecentre", "theatre", "worship"],
  sanat: ["gallery", "museum", "theatre"],
  yemek: ["dessert"],
  eglence: ["cinema", "themepark", "escape", "bowling", "livemusic"], // no "arcade": in OSM that is mostly internet and PlayStation cafés (17.12, 24 of 80 fun plans); Keşfet still lists them
  doga: ["park", "nature", "lake", "beach", "picnic"],
  alisveris: ["mall"],
  fotograf: ["viewpoint", "historic"],
  manzara: ["viewpoint", "lake", "park"],
};
export const MEAL_CATS = ["local", "restaurant"];
const SWEETS = /baklava|pastane|pastaneleri|dondurma|tatlıcı|yufka/;
const SNACKS = ["dessert", "cafe", "streetfood", "cinema", "theatre", "bowling", "karting", "escape", "billiards", "themepark"]; // one of each a day: Gaziantep day 3 was five baklava shops in a row, day 1 two cinemas
export const activityCats = (a: Pick<Answers, "interests">) => [...new Set(a.interests.flatMap((i) => INTEREST_CATS[i]))];
// Asked-for interests come first; when nothing nearby fits them, these keep the day from going empty (said in the stop's reason).
export const FALLBACK_CATS = ["museum", "historic", "park", "viewpoint", "mall", "worship", "culturecentre", "nature", "lake", "gallery"];
export const allCats = (a: Pick<Answers, "interests">) => [...new Set([...activityCats(a), ...FALLBACK_CATS, ...MEAL_CATS])];
// Without readable hours: cinemas and stages don't run in the morning, nobody wants ice cream at 9.
const EARLIEST: Record<string, number> = { cinema: 12 * 60, theatre: 17 * 60, dessert: 11 * 60 };
// Global chains: a local place nearby is the better lunch in a province trip (within ~2 km they lose).
const CHAIN = /\b(mcdonald|burger king|kfc|popeyes|domino|sushico|starbucks|little caesars|pizza hut|subway|arby)/i;
const EVENING_CATS = ["viewpoint", "livemusic", "theatre", "cinema", "park", "mall"];

const PACE = { relaxed: 3, normal: 4, packed: 5 };
// OSM stops are short (30–90 min), so a day keeps going until this hour even past the pace count, up to 3 more stops.
const FILL_UNTIL = { relaxed: 15 * 60 + 30, normal: 16 * 60 + 30, packed: 17 * 60 + 15 };
const WALK_LIMIT_KM = { low: 0.8, medium: 1.5, high: 2.5 }, WALK_CAP_KM = { low: 4, medium: 8, high: 14 }; // same limits as the İstanbul engine
const DAY_END = 22 * 60, FAR_KM = 12, TRIP_KM = 25, SAVED_KM = 50; // a place they saved is worth a longer first leg // one leg; the day's first stop may be a day trip (straight line)
// OSM names that are only a kind ("Heykel", "Anıt", "view") tell a visitor nothing: never a stop.
// Everyday shops and rooms OSM tags as mall/cinema: a 90-minute visit to them makes no trip.
// Letter lookarounds, not \b: \b sees "ç", "ş" as non-letters, so "Çocuk Parkı" slipped through (live Rize plan, 17.12).
const NOT_A_SIGHT = /(?<!\p{L})(otopark|internet ?ka?fe|internet ?cafe|playstation|ps ?ka?fe|bilardo|fatura|züccaciye|hırdavat|manifatura|toptan|ev fon|çocuk parkı|oyun parkı|migros|carrefour|a101|bim|şok market|file market|ev yaşam|şarküteri|erzak|kafeterya|konferans salonu|kuaför|berber|güzellik salonu|eczane|emlak)(?!\p{L})/iu;
const GENERIC = /^(pastry|main|sinema|cinema|restoran|restaurant|cafe|kafe|lokanta|dönerci|pastane|anıt|heykel|büst|harabe(ler)?|kalıntı|view(point)?|manzara|seyir|park|cami(i)?|mescit|türbe|çeşme|mezarlık|kale|plaj|göl|gölet|piknik( alanı)?|mesire( alanı)?|çarşı|pazar|avm|meydan|meydanı|mağara|cave|ice cave|şelale|waterfall|kilise|church|kaplıca|buhar çıkışı)$/i;
// Places with a website or listed hours are usually the notable ones: they count as 40% closer.
// A place with official hours (muze.gov.tr) counts as nearer still: the plan should lean on what we could verify.
// Friday noon prayer: mosques close to visitors roughly 12:00-14:30 (an estimate; the exact time moves with the season).
const MOSQUE = /cami|mescit|mescid|mosque/i, mosque = (p: { name: string }) => MOSQUE.test(p.name.toLocaleLowerCase("tr")), // "ULU CAMİ": the Turkish İ never matches /i
  JUMA = [12 * 60, 14 * 60 + 30];
// A Wikidata entry means the place is known beyond the street (most have a Commons photo): almost as strong as official hours.
// Plain neighbourhood parks and malls (no Wikidata, no website) are what made plans look random (17.12, 12 provinces: 36% known stops): they count as 3× farther.
// Open-air stops need daylight: in winter it is dark by about 16:30 across Türkiye.
const OUTDOOR = ["nature", "lake", "viewpoint", "picnic", "park", "beach"];
const LOW = (p: ProvincePlace) => !p.wikidata && !p.website && !p.official && (p.category === "park" || p.category === "mall");
const weight = (p: ProvincePlace, d: number) => (p.official ? d * 0.3 : p.wikidata ? d * 0.45 : p.website || p.openingHours ? d * 0.6 : d) * (LOW(p) ? 3 : 1);

// OSM opening_hours, read only as far as it is safe: month ranges ("Apr-Oct"), day ranges, one or more "HH:MM-HH:MM" windows, "off"/"closed";
// holiday selectors (PH, SH) are dropped ("Mo,PH off" = closed on Mondays). Anything else (dates, "sunrise-sunset", week numbers…)
// makes the whole string unreadable: the place stays in, marked "not verified".
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Minutes from midnight; `close` past 1440 means it runs past midnight. `parts` lists the windows when there is a break. */
/** A place the planner will put in as a sight: not a bare "Park"/"Harabeler", not a shop. Shared with the must-see picker (/api/places?named=1). */
// A name made only of these words names no place ("Sunset view point", "nuestro sunset"); a Latin/Turkish name is required (an Armenian-only copy of "Eski Van").
const LOOK_WORDS = new Set(["sunset", "view", "point", "viewpoint", "nuestro", "the", "best", "beautiful", "seyir", "noktası", "terası", "manzara", "manzarası", "bakış", "açısı", "gün", "batımı"]);
const NOT_A_STOP = /(?<!\p{L})(kuru ?yemiş\p{L}*|ekmek|fırın\p{L}*|firin\p{L}*|unlu mamul|yufka\p{L}*|tenis kortu|halı saha|spor salonu|market)(?!\p{L})/iu; // fine for a restaurant name ("Etli Ekmek"), not for a stop (live Aydın: "Kervan Kuruyemiş", "Akkuş Ekmek")
// Both lowerings: "tr" folds "MİGROS" to "migros" but turns ASCII "INTERNET" into "ınternet"; plain lowering does the reverse.
const folds = (name: string) => [name.toLocaleLowerCase("tr"), name.toLowerCase()];
export const isNamedSight = (name: string) => { const n = name.trim(), lo = n.toLocaleLowerCase("tr"); return !folds(n).some((l) => NOT_A_STOP.test(l) || NOT_A_SIGHT.test(l)) && n.length > 3 && !GENERIC.test(n) && /[a-zçğıöşüâîû]{3}/.test(lo) && n.split(/\s+/).some((w) => !LOOK_WORDS.has(w.toLocaleLowerCase("tr"))) && !/^(viewpoint|view|lookout)\b/.test(lo) && !/(?<!\p{L})(heykeli?|büstü?|statue)\s*\d+$/u.test(lo); };

export type Win = { open: number; close: number; parts?: { open: number; close: number }[] };
type Rule = { days: Set<number> | null; months: Set<number> | null; win: Win | false | null };
const D = "(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)", M = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)";
const SPLIT = new RegExp(`;|(?<=\\d)\\s*,\\s*(?=${D})`), MONTH_SPEC = new RegExp(`^(${M}(?:\\s*[-,]\\s*${M})*)(?::|\\s|$)`), DAY_SPEC = new RegExp(`^(${D}(?:\\s*[-,]\\s*${D})*)(?::|\\s|$)`);
const range = (spec: string, names: string[]) => {
  const out = new Set<number>();
  for (const part of spec.split(",").map((x) => x.trim())) {
    if (part === "PH" || part === "SH") continue;
    const [from, to] = part.split("-").map((x) => names.indexOf(x.trim()));
    if (from < 0 || (to != null && to < 0)) return null; // "Mo-PH": a holiday can't end a range; unreadable (and no endless loop)
    for (let d = from; ; d = (d + 1) % names.length) { out.add(d); if (to == null || d === to) break; }
  }
  return out;
};
function rules(oh?: string | null): Rule[] | null {
  if (!oh || /24\/7/.test(oh)) return null;
  const out: Rule[] = [];
  // ";" separates rules; so does a comma after a time that starts a new day spec ("Mo-Fr 08:00-17:00, Sa,Su 08:00-19:00").
  for (const raw of oh.split(SPLIT)) {
    let rule = raw.trim();
    if (!rule) continue;
    const mo = rule.match(MONTH_SPEC);
    const months = mo ? range(mo[1], MONTHS) : null;
    if (mo && !months) return null;
    if (mo) rule = rule.slice(mo[0].length).trim();
    const m = rule.match(DAY_SPEC);
    const days = m ? range(m[1], DAYS) : null;
    if (m && !days) return null;
    if (m && !days!.size) continue; // a holiday-only rule ("PH off"): holidays aren't known here
    const rest = rule.slice(m ? m[0].length : 0).trim();
    const t = rest.match(/^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})*/);
    let win: Rule["win"];
    if (/^(off|closed)$/.test(rest)) win = false;
    // A quoted comment ("Summer") or a plain "open" after the times changes nothing; any other modifier ("off", "+") makes it unreadable.
    else if (t && rest.slice(t[0].length).replace(/"[^"]*"/g, "").trim().replace(/^open$/, "")) return null;
    else if (t) {
      const parts = [...t[0].matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g)].map((x) => {
        const open = +x[1] * 60 + +x[2], close = +x[3] * 60 + +x[4];
        return { open, close: close <= open ? close + 1440 : close }; // "18:00-02:00": till 2 at night
      });
      win = { open: parts[0].open, close: parts.reduce((m, x) => Math.max(m, x.close), 0), ...(parts.length > 1 ? { parts } : {}) };
    } else if (!rest && (days || months)) win = null; // "Mo-Fr": open those days, hours unknown
    else return null;
    out.push({ days, months, win });
  }
  return out.length ? out : null;
}
/** The day's opening hours: false = closed that day, null = open or unknown (stays in, unverified). dow: 0 = Monday; month: 0 = January.
 *  shortcut: without a month, the current UTC month is used (off by a few hours at a month's turn), pass it when the date is known. */
export function hoursOn(oh: string | null | undefined, dow: number, month = new Date().getUTCMonth()): Win | false | null {
  const rs = rules(oh);
  if (!rs) return null;
  let found: Rule["win"] | undefined;
  for (const r of rs) if ((!r.days || r.days.has(dow)) && (!r.months || r.months.has(month))) found = r.win; // the last matching rule wins, as in OSM
  return found === undefined ? false : found; // a day no rule names is closed
}
/** Does a stay of `len` minutes from `start` fit inside one window (not across a midday break)? */
export const fits = (w: Win, start: number, len: number) => (w.parts ?? [w]).some((x) => x.open <= start && start + len <= x.close);
// Days the place is open, or null when every day is (or it can't be read).
export function openDays(oh?: string | null): Set<number> | null {
  if (!rules(oh)) return null;
  const open = new Set([0, 1, 2, 3, 4, 5, 6].filter((d) => hoursOn(oh, d) !== false));
  return open.size === 7 ? null : open;
}
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0; };

/** `at` is when the trip was made: a plan for today never starts before that moment (Türkiye is UTC+3 all year). */
export function planProvince(places: ProvincePlace[], a: Answers, city: string, lang: Lang = "tr", at = new Date(), fx: { rate: number; date: string } | null = null): Plan {
  const tx = (tr: string, en: string) => (lang === "en" ? en : tr);
  const fare = a.transport === "public" ? FARES[city] : undefined, ride = fare && (a.student && fare.busStudentTRY != null ? fare.busStudentTRY : fare.busFullTRY);
  const local = new Date(at.getTime() + 3 * 3600e3), today = local.toISOString().slice(0, 10);
  const nowMin = Math.ceil((local.getUTCHours() * 60 + local.getUTCMinutes()) / 15) * 15;
  const wanted = activityCats(a), extra = FALLBACK_CATS.filter((c) => !wanted.includes(c));
  const memo = <T>(f: (p: ProvincePlace) => T) => { const m = new Map<ProvincePlace, T>(); return (p: ProvincePlace) => { if (!m.has(p)) m.set(p, f(p)); return m.get(p)!; }; }; // seen() asks for each name thousands of times: a 14-day plan spent ~0.6 s in toLocaleLowerCase
  const nm = memo((p) => p.name.toLocaleLowerCase("tr").trim());
  // Same name without filler words: "… Evi Müzesi" and "… Evi ve Müzesi" are one place (only equality, prefixes would join different museums).
  const core = memo((p) => nm(p).replace(/\b(ve|and|müzesi|müze|museum|camii|cami)\b|\([^)]*\)|[^\p{L}\p{N}]/gu, ""));
  const named = (p: ProvincePlace) => isNamedSight(p.name); // "MİGROS": the Turkish İ never matches /i
  const kind = (p: ProvincePlace) => wanted.includes(p.category) || extra.includes(p.category);
  // A swapped-out place stays out, and so does its OSM twin (node + area of the same place, a few metres apart).
  const skipped = places.filter((p) => (a.skip ?? []).includes(p.id));
  const ok = (p: ProvincePlace) => named(p) && !skipped.some((s) => s.id === p.id || (nm(s) === nm(p) && km(s, p) < 0.5));
  const acts0 = places.filter((p) => kind(p) && ok(p) && (p.category !== "mall" || a.interests.includes("alisveris"))); // a mall is a trip stop only for shoppers, even in a thin province
  const groups = a.interests.map((i) => INTEREST_CATS[i]).filter((g) => g.length);
  const meals = places.filter((p) => MEAL_CATS.includes(p.category) && !GENERIC.test(p.name.trim()) && !folds(p.name).some((l) => NOT_A_SIGHT.test(l) || SWEETS.test(l))); // live Gaziantep: dinner at "Baklavaci Gulluoglu" // "Lokanta" alone is not a place to look for
  // Start from the province's busiest spot (the place with most others within 3 km): the old town, not a far-off district.
  // Restaurants count too, so the start is a town centre, not a cluster of remote lakes with nowhere to eat.
  // Skipped places still count here, so swapping one stop never moves the whole trip to another part of the province.
  const all = [...places.filter((p) => kind(p) && named(p)), ...meals];
  const hub = all.map((p) => ({ p, n: all.filter((q) => km(p, q) <= 3).length })).sort((x, y) => y.n - x.n)[0]?.p;
  const centre = hub ? { lat: hub.lat, lng: hub.lng } : { lat: median(places.map((p) => p.lat)), lng: median(places.map((p) => p.lng)) };
  // Where the traveller sleeps, when they said: every day starts there (a pick from another province is ignored).
  const stay = a.base && places.some((p) => km(a.base!, p) <= 15) ? a.base : null; // in this province: close to one of its places (Alanya counts for Antalya)
  const base = stay ? { lat: stay.lat, lng: stay.lng } : centre;
  // Plain neighbourhood parks and malls only fill a thin area: with enough other places around where the days start (a full first three days) they never become a stop
  // (a mall stays when shopping was asked for). Counted near the start, so Hakkâri or Giresun keep their parks instead of an empty day 1.
  const coldStart = [11, 12, 1, 2, 3, 4].includes(Number(a.startDate.slice(5, 7))); // beaches are skipped in winter: they must not count as alternatives either (Antalya family nature plan fell to 2 stops)
  const strong = acts0.filter((p) => !LOW(p) && km(base, p) <= FAR_KM && !(coldStart && (p.category === "beach" || p.category === "themepark" || p.amusement))).length;
  const acts = strong >= PACE[a.pace] * Math.min(a.days, 3) ? acts0.filter((p) => p.category === "mall" || !LOW(p)) : acts0;
  // Places the traveller saved go first on the first day they are open and within reach.
  const wish = (a.mustSee ?? []).map((id) => places.find((p) => p.id === id)).filter((p): p is ProvincePlace => !!p && !!category(p.category) && ok(p)); // a swapped-out saved place stays out
  const used = new Set<string>();
  const names: string[] = [], cores = new Set<string>();
  // OSM often has a place twice (node + area, "Sera Gölü" and "Sera Gölü Tabiat Parkı").
  const seen = (p: ProvincePlace) => used.has(p.id) || (p.category === "museum" && taken.some((q) => q.category === "museum" && km(p, q) < 0.15)) || (core(p).length >= 4 && cores.has(core(p))) || names.some((n) => n === nm(p) || (Math.min(n.length, nm(p).length) >= 6 && (n.startsWith(nm(p)) || nm(p).startsWith(n))));
  const taken: ProvincePlace[] = [];
  const take = (p: ProvincePlace) => { used.add(p.id); names.push(nm(p)); cores.add(core(p)); taken.push(p); };
  // OSM restaurants carry no price level, so "Fark etmez" (3 = any price is fine) is estimated as mid-range, not as fine dining.
  const mealPer = (p: ProvincePlace) => MEAL_ESTIMATE_TRY[p.fastFood ? 1 : Math.min(a.foodLevel, 2) as 1 | 2];
  const label = (z: string) => z as Zone; // shortcut: province days carry a district name where İstanbul has a Zone; zoneLabel shows it as is

  const item = (kind: PlanItem["kind"], p: ProvincePlace, start: number, minutes: number, tr: PlanItem["travel"], reason: string, zone: string): PlanItem => ({
    kind, placeId: p.id, name: (lang === "en" && p.nameEn ? p.nameEn : p.name).replace(/i\u0307/g, "i"), zone: label(zone), lat: p.lat, lng: p.lng, start: toHHMM(start), end: toHHMM(start + minutes), travel: tr,
    cost: kind === "meal"
      ? { perPerson: mealPer(p), total: mealPer(p) * a.people, status: "tahmin", savingsTotal: 0, note: tx("Yemek tutarı mekân türüne ve seçtiğin fiyat seviyesine göre tahmindir, menü fiyatı değildir.", "Meal amount is an estimate by kind of place and your price level, not a menu price.") }
      // A dessert or coffee break is spending, not a ticket: half a cheap meal per person, marked as an estimate (was "Giriş ücreti Bilinmiyor").
      : ["cafe", "dessert", "streetfood"].includes(p.category) ? { perPerson: MEAL_ESTIMATE_TRY[1] / 2, total: (MEAL_ESTIMATE_TRY[1] / 2) * a.people, status: "tahmin", savingsTotal: 0, note: tx("Mola tutarı tahmindir (kişi başı bir tatlı ya da içecek), menü fiyatı değildir.", "Break amount is an estimate (one dessert or drink per person), not a menu price.") }
      : p.official?.free ? { perPerson: 0, total: 0, status: "dogrulandi", savingsTotal: 0, note: tx("Giriş ücretsiz (resmî sayfa).", "Free entry (official page).") }
      : a.visitor === "local" && a.museumCard && p.official?.museumCard ? { perPerson: 0, total: 0, status: "dogrulandi", savingsTotal: (p.official.priceTRYCitizen ?? 0) * a.people, note: tx("Müzekart geçerli (resmî sayfa): Müzekart ile giriş ücretsiz.", "Müzekart is valid (official page): free entry with the card.") }
      : a.visitor === "local" && p.official?.priceTRYCitizen != null ? { perPerson: p.official.priceTRYCitizen, total: p.official.priceTRYCitizen * a.people, status: "dogrulandi", savingsTotal: 0, note: tx(`T.C. vatandaşı tam bilet ${p.official.priceTRYCitizen} TL (resmî sayfa).${p.official.museumCard === false ? " Müzekart geçmez." : ""}`, `Turkish citizens, full ticket ${p.official.priceTRYCitizen} TL (official page).${p.official.museumCard === false ? " Müzekart not valid." : ""}`) }
      : a.visitor === "foreign" && p.official?.priceEUR != null && fx ? ((tl) => ({ perPerson: tl, total: tl * a.people, status: "tahmin" as const, savingsTotal: 0, note: tx(`Yabancı ziyaretçi: kişi başı ${p.official!.priceEUR} € (resmî sayfa) ≈ ${tl.toLocaleString("tr-TR")} TL, TCMB ${fx.date} satış kuruyla (${fx.rate.toLocaleString("tr-TR")}). Gişede kur farklı olabilir.`, `Foreign visitors: €${p.official!.priceEUR} per person (official page) ≈ ${tl.toLocaleString("en-US")} TL at the TCMB selling rate of ${fx.date} (${fx.rate}). The rate at the ticket office may differ.`) }))(Math.round(p.official.priceEUR * fx.rate))
      : a.visitor === "foreign" && p.official?.priceEUR != null ? { perPerson: null, total: null, status: "dogrulandi", savingsTotal: 0, note: tx(`Yabancı ziyaretçi: kişi başı ${p.official.priceEUR} € (resmî sayfa). Avro olduğu için TL toplamına eklenmedi.`, `Foreign visitors: €${p.official.priceEUR} per person (official page). Not added to the TL total, as it is in euros.`) }
      : { perPerson: null, total: null, status: "bilinmiyor", savingsTotal: 0, note: officialNote(p) }, // the "unknown" tag and the day's reality check already say the rest
    // OSM stops are unverified (the day's reality check says so once); a muze.gov.tr match carries its official hours and source.
    hoursVerified: kind !== "meal" && !!p.official, flags: [...(kind !== "meal" && p.official?.boxOffice ? [tx(`Son giriş ${p.official.boxOffice}.`, `Last entry ${p.official.boxOffice}.`)] : []), ...(p.category === "worship" ? [mosque(p) ? tx("Namaz vakitlerinde turist ziyaretine kapanabilir; Cuma 12:00–14:30 arasına (tahmin) bu yüzden konmadı. Omuz ve diz örtülü gir.", "May close to visitors at prayer times; kept out of Friday 12:00–14:30 (estimate) for that reason. Cover shoulders and knees.") : tx("Ayin ya da ibadet sırasında ziyarete kapanabilir; omuz ve diz örtülü gir.", "May close to visitors during services; cover shoulders and knees.")] : [])], reason,
    ...(kind !== "meal" && p.official ? { hoursSource: p.official.source, hoursCheckedAt: p.official.checkedAt } : {}),
    category: p.category,
  });
  // What the official page says about the ticket when no TL price is listed for Turkish citizens.
  const officialNote = (p: ProvincePlace) => [
    a.visitor === "foreign" && p.official?.priceEUR != null ? tx(`Yabancı ziyaretçi: ${p.official.priceEUR} € (resmî sayfa).`, `Foreign visitors: €${p.official.priceEUR} (official page).`) : "",
    a.visitor === "local" && p.official?.museumCard ? tx("MüzeKart geçerli.", "Müzekart is valid here.") : "",
  ].filter(Boolean).join(" ");
  // Nearest new restaurant within 5 km; with few restaurants (thin provinces) one from an earlier day, then up to 10 km.
  const nearestMeal = (pos: { lat: number; lng: number }, today: Set<string>, open: (p: ProvincePlace) => boolean) => {
    const near = (ok: (p: ProvincePlace) => boolean, r: number) => meals.filter((p) => ok(p) && open(p)).map((p) => ({ p, d: km(pos, p) })).filter((x) => x.d <= r).sort((x, y) => x.d + (CHAIN.test(x.p.name) ? 2 : 0) - y.d - (CHAIN.test(y.p.name) ? 2 : 0))[0]?.p;
    const fresh = near((p) => !seen(p), 5) ?? near((p) => !seen(p), 10) ?? near((p) => !seen(p), TRIP_KM); // a stop out of town (a höyük 10 km out) still gets a meal back in town
    if (fresh) return { m: fresh, again: false };
    const again = near((p) => !today.has(p.id), 10) ?? near((p) => !today.has(p.id), TRIP_KM);
    return again ? { m: again, again: true } : null;
  };

  const days: PlanDay[] = [];
  for (let i = 0; i < a.days; i++) {
    const date = addDays(a.startDate, i), winter = [11, 12, 1, 2, 3, 4].includes(Number(date.slice(5, 7))), dark = [11, 12, 1, 2].includes(Number(date.slice(5, 7))); // swim season ends in April, but March–April light lasts past 18:30
    const items: PlanItem[] = [], warnings: string[] = [], mealsToday = new Set<string>();
    const snacks = new Set<string>();
    let pos = base, back: { lat: number; lng: number } | null = null, t = toMin(a.startTime), walked = 0, visits = 0, worship = 0, lows = 0, lunch = false, far = false, hopped = false;
    const zone = city; // OSM addresses rarely carry a reliable district, so days are labelled by province
    if (date === today && nowMin > t) t = nowMin;
    if (date < today) t = DAY_END; // a swap long after the trip was made never re-plans days already over
    // Walk only within the chosen leg and daily limits; past them a ride (straight line × 1.3, ~4.5 km/h walk, ~20 km/h in town, ~70 km/h past 15 km).
    const leg = (from: { lat: number; lng: number }, to: { lat: number; lng: number }): PlanItem["travel"] => {
      const street = km(from, to) * 1.3, walk = street <= WALK_LIMIT_KM[a.walking] && walked + street <= WALK_CAP_KM[a.walking];
      return { mode: walk ? "walk" : a.transport, minutes: walk ? Math.round((street / 4.5) * 60) : Math.round((Math.min(street, 15) / 20 + Math.max(0, street - 15) / 70) * 60) + 8, km: Math.round(street * 10) / 10, costTotal: !walk && ride && street <= TRIP_KM ? ride * a.people : null }; // a town bus fare, not an intercity one
    };
    const go = (tr: PlanItem["travel"], p: ProvincePlace, end: number) => { take(p); if (tr.mode === "walk") walked += tr.km; t = end; back = pos; pos = p; };
    let drive: PlanItem["travel"] | null = null;
    // A stay out in a district (Akkuş for Ordu) with too few unused places nearby: this day starts in town, after the drive.
    if (stay && km(stay, centre) > TRIP_KM && t < DAY_END - 180 && acts.filter((p) => !seen(p) && km(stay, p) <= TRIP_KM).length < PACE[a.pace] && !wish.some((p) => !seen(p) && km(stay, p) <= SAVED_KM)) { // a saved place near the stay keeps the day there
      drive = leg(stay, centre); t += drive.minutes; pos = centre;
      warnings.push(tx(`Kaldığın yerin çevresinde bu gün için yeterli yer kalmadı; gün ${city} merkezinde başlıyor (yaklaşık ${drive.km.toLocaleString("tr-TR")} km, ${drive.minutes} dk yol, tahmin).`, `Not enough places left near where you stay for this day; it starts in central ${city} (about ${drive.km.toLocaleString("en-US")} km, ${drive.minutes} min away, estimate).`));
    }
    const dow = (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7, month = +date.slice(5, 7) - 1; // 0 = Monday, as in DAYS
    const hours = (p: ProvincePlace) => hoursOn(p.openingHours, dow, month);
    const eat = (when: number, meal: "lunch" | "dinner") => {
      const what = meal === "lunch" ? tx("Öğle yemeği", "Lunch") : tx("Akşam yemeği", "Dinner");
      // Not on a day it is closed, nor outside its readable hours (rough: the walk there is under ~30 min).
      const open = (p: ProvincePlace) => { const w = hours(p); if (w === false) return false; if (!w) return true; const arrive = Math.max(t + leg(pos, p).minutes, when); return (w.parts ?? [w]).some((x) => Math.max(arrive, x.open) - arrive <= 60 && Math.max(arrive, x.open) + 75 <= Math.min(x.close, DAY_END)); }; // a later-opening one would push the meal past the day's end
      const found = nearestMeal(pos, mealsToday, open), m = found?.m;
      if (!m) { warnings.push(tx(`${what} için yakında başka kayıtlı restoran bulunamadı; yeri sen seç.`, `No other listed restaurant nearby for ${meal}; pick a place yourself.`)); return; }
      const w = hours(m), tr = leg(pos, m), arrive = Math.max(t + tr.minutes, when), part = w && (w.parts ?? [w]).find((x) => Math.max(arrive, x.open) + 75 <= x.close), start = Math.max(arrive, part ? part.open : 0); // not before it opens (or reopens after a break)
      if ((w && !part) || start + 75 > DAY_END) return; // no window it fits in
      const it = item("meal", m, start, 75, tr, tr.km < 1 ? tx(`${what}: rotana yakın.`, `${what}: close to your route.`) : tx(`${what}: rotana yakın kayıtlı bir yer (${tr.km.toLocaleString("tr-TR")} km).`, `${what}: a listed place near your route (${tr.km} km).`), zone);
      if (found!.again) it.flags.push(tx("Bu yer daha önceki bir günde de önerildi; yakında başka kayıtlı restoran yok.", "Also suggested on an earlier day; no other listed restaurant nearby."));
      items.push(it); mealsToday.add(m.id);
      if (found!.again) { if (tr.mode === "walk") walked += tr.km; t = start + 75; back = pos; pos = m; } else go(tr, m, start + 75);
    };
    // Only places open this day (when their hours can be read) that still fit before `until`, nearest first.
    // The opening window a visit arriving now can use: with a midday break, the first one with room for the visit (up to 45 min) after arrival.
    const win = (p: ProvincePlace, floor = 0) => { const w = hours(p); if (!w) return null; const arrive = Math.max(t + leg(pos, p).minutes, floor), ps = w.parts ?? [w], need = Math.min(category(p.category)?.minutes ?? 45, 45); return ps.find((x) => x.close >= Math.max(arrive, x.open) + need) ?? ps[ps.length - 1]; };
    // When it can start: on arrival, but not before it opens (nor before `floor`).
    const startAt = (p: ProvincePlace, floor = 0) => Math.max(t + leg(pos, p).minutes, floor, win(p, floor)?.open ?? 0);
    const endBy = (p: ProvincePlace, until: number, floor = 0) => Math.min(until, win(p, floor)?.close ?? until);
    // Places open this day that fit before `until` (and before they close) with at most an hour's wait, nearest first.
    const rank = (p: ProvincePlace, d: number) => (i === 0 && p.official ? d * 0.05 : weight(p, d)) + (back ? Math.max(0, km(back, pos) - km(back, p)) : 0);
    const pick = (cats: string[], maxKm: number, until = DAY_END - 90, floor = 0, shortLeg = 35, from = acts) =>
      from.filter((p) => cats.includes(p.category) && !seen(p) && (lows < 1 || !LOW(p)) && !snacks.has(p.category) && // at most one plain neighbourhood park or mall a day: Kırşehir day 3 was seven of them
         hours(p) !== false && !(winter && (/\b(aqua|su ?park|water ?park)\b/i.test(p.name) || p.category === "beach" || p.category === "themepark" || p.amusement || /luna ?park|aktur ?park/i.test(p.name))) && (p.category !== "worship" || worship < 2) && (category(p.category)!.minutes > 45 || leg(pos, p).minutes <= (p.category === "worship" ? Math.min(shortLeg, 55) : shortLeg)))
        .map((p) => ({ p, d: km(pos, p) })).filter((x) => x.d <= maxKm)
        .filter((x) => { const f = Math.max(floor, EARLIEST[x.p.category] ?? 0), s = startAt(x.p, f); return s - (t + leg(pos, x.p).minutes) <= 20 && !(dark && OUTDOOR.includes(x.p.category) && s >= 16 * 60) && !(dow === 4 && mosque(x.p) && s < JUMA[1] && s + category(x.p.category)!.minutes > JUMA[0]) && (!x.p.official?.boxOffice || s <= toMin(x.p.official.boxOffice)) && s + Math.min(category(x.p.category)!.minutes, 45) <= endBy(x.p, until, f); })
        .sort((x, y) => rank(x.p, x.d) - rank(y.p, y.d))[0];
    // Interests take turns, so a "history + nature" day gets both, nearest first; only when none fits nearby, other kinds of places.
    // Extra afternoon stops only from places the remaining days won't need (thin provinces keep their later days).
    // Counted near the start point with a margin: far-off or duplicate-named places rarely make it into a later day.
    const spare = () => acts.filter((p) => km(base, p) <= FAR_KM && !seen(p)).length > (a.days - i - 1) * (PACE[a.pace] + 2);
    for (let n = 0, idle = 0, reach = FAR_KM; (visits < PACE[a.pace] || (t < FILL_UNTIL[a.pace] && visits < PACE[a.pace] + 3 && spare())) && t < DAY_END - 90; n++) {
      const round = groups.length || 1;
      if (idle >= round) { if (!visits && reach > FAR_KM && t < 11 * 60) { t += 30; reach = FAR_KM; idle = 0; continue; } if (visits && !lunch && t <= 15 * 60) { lunch = true; idle = 0; eat(Math.max(t, 12 * 60 + 30), "lunch"); continue; } /* nothing more near this stop: lunch back in town, then look again from there (Mardin, Sivas day 3 ended at 11:00) */ /* a stay out in a district (Kaş, Alaçatı) runs out of places 12 km around by noon: one longer hop a day, in daylight, while later days keep enough places */ if (visits && !hopped && t < (dark ? 15 : 17) * 60 && acts.filter((p) => km(base, p) <= TRIP_KM && !seen(p)).length > (a.days - i - 1) * (PACE[a.pace] + 2)) { far = hopped = true; idle = 0; continue; } if (visits || reach > FAR_KM) break; reach = TRIP_KM; idle = 0; }
      const group = groups[n % round]; // turns go by interest, not by OSM category (history has many categories, nature few)
      const want = wish.length ? pick(wish.map((p) => p.category), visits ? TRIP_KM : SAVED_KM, undefined, 0, Infinity, wish) : undefined; // same hours, Friday-prayer and last-entry checks as any stop
      const lim = visits ? (far ? TRIP_KM : FAR_KM) : reach, hit = want || (group && pick(group, lim)) || pick(wanted, lim) || pick(extra, lim) || (visits < 3 ? pick(wanted, lim, undefined, 0, visits ? 55 : Infinity) || pick(extra, lim, undefined, 0, visits ? 55 : Infinity) : undefined);
      if (!hit) { idle++; continue; }
      const c = category(hit.p.category)!, tr = leg(pos, hit.p), f = EARLIEST[hit.p.category] ?? 0, start = startAt(hit.p, f);
      const len = Math.min(c.minutes, endBy(hit.p, DAY_END - 90, f) - start); // late in the day a shorter visit beats none; dinner keeps its room
      if (len < Math.min(45, c.minutes)) { idle++; continue; }
      idle = 0; far = false;
      // Lunch at noon, or once half the day's stops are done after 11:30, so the afternoon isn't left empty.
      if (!lunch && t <= 15 * 60 && (start >= 12 * 60 || (visits >= Math.ceil(PACE[a.pace] / 2) && t >= 11 * 60 + 30))) { lunch = true; eat(Math.max(t, 12 * 60 + 30), "lunch"); continue; }
      const asked = wanted.includes(hit.p.category), saved = hit === want;
      const why = a.interests.find((x) => INTEREST_CATS[x].includes(hit.p.category));
      items.push(item("visit", hit.p, start, len, tr, saved ? tx("Kaydettiğin yer.", "A place you saved.") : asked && why ? tx(`${interestLabel("tr", why)} ilgine uyuyor (${c.tr.toLocaleLowerCase("tr")}).`, `Matches your interest: ${interestLabel("en", why)} (${c.en.toLowerCase()}).`) : asked ? tx(`İlgi alanına uyuyor: ${c.tr}.`, `Fits your interests: ${c.en}.`) : tx(`Yakında ilgi alanına uyan yer kalmadı; yakındaki bir seçenek: ${c.tr}.`, `Nothing nearby matched your interests; a nearby option: ${c.en}.`), zone));
      go(tr, hit.p, start + len); visits++; if (hit.p.category === "worship") worship++; if (LOW(hit.p)) lows++; if (SNACKS.includes(hit.p.category)) snacks.add(hit.p.category);
    }
    // Today chosen late: regular visits are over, but an evening stop can still fill the day.
    if (visits || (a.evening && date === today)) {
      if (visits) { // a late empty day goes straight to the evening stop: dinner would take its last hour
        if (!lunch && t <= 15 * 60 + 30) eat(Math.max(t, 12 * 60 + 30), "lunch"); // a short morning still gets lunch
        eat(18 * 60 + 30, "dinner");
        if (visits === 1 && !warnings.some((w) => w.includes("serbest"))) warnings.push(tx("Bu gün yakında plana uyan tek kayıtlı yer var; günün geri kalanı serbest.", "Only one listed place nearby fits this day; the rest of the day is free."));
        const last = items.at(-1)!, prev = items.at(-2);
        if (last.kind === "meal" && prev && toMin(last.start) - last.travel.minutes - toMin(prev.end) >= 180) warnings.push(tx(`${prev.end}–${last.start} arası serbest zaman: yakında plana uyan başka kayıtlı yer kalmadı.`, `${prev.end}–${last.start} is free time: no other listed place nearby fits the plan.`));
      }
      // "Akşam yemekten sonra da gezerim": one stop after dinner, if something fits before 22:00.
      if (a.evening) {
        const e = pick(EVENING_CATS, 5, DAY_END, 19 * 60);
        const tr = e && leg(pos, e.p), start = e ? startAt(e.p, 19 * 60) : DAY_END, len = e ? Math.min(category(e.p.category)!.minutes, endBy(e.p, DAY_END, 19 * 60) - start) : 0;
        if (e && tr && len >= Math.min(45, category(e.p.category)!.minutes)) { items.push(item("evening", e.p, start, len, tr, tx("Akşam programı istedin.", "You asked for an evening plan."), zone)); go(tr, e.p, start + len); }
        else warnings.push(tx("Akşam yemeğinden sonra 22:00’ye kadar yakında uygun bir yer bulunamadı.", "Nothing nearby fits after dinner before 22:00."));
      }
      if (!visits && !items.some((it) => it.kind === "evening")) items.length = 0; // a late day with no evening stop stays empty (no lone dinner)
    } else {
      items.length = 0; // no visit fits: a lone lunch would still count in the budget of a "free day"
      if (t >= DAY_END - 90 && date <= today) warnings.push(tx("Bu gün için vakit kalmadı.", "No time left for this day."));
      else warnings.push(tx("Bu gün için kayıtlı yeni bir yer kalmadı; serbest gün.", "No more listed places for this day; it's a free day."));
    }
    items.sort((x, y) => toMin(x.start) - toMin(y.start));
    // The drive into town is part of the first stop's leg, so travel time, distance and the transport total show it.
    if (drive && items[0]) items[0] = { ...items[0], travel: { mode: a.transport, minutes: drive.minutes + items[0].travel.minutes, km: Math.round((drive.km + items[0].travel.km) * 10) / 10, costTotal: null } };
    days.push({ index: i, date, weekday: weekdayOf(date), zone: label(zone), items, walkedKm: Math.round(walked * 10) / 10, warnings });
  }

  // On day 1, not in adjustments: the free preview must say it too.
  days[0]?.warnings.unshift(tx(`${city} planında “resmî kaynak” linki olmayan yerlerin açılış saatleri, giriş ücretleri ve ulaşım ücretleri doğrulanmadı. Gitmeden kontrol et.`, `In this ${city} plan, unless a stop links an official source, its opening hours, ticket and transport fares are not verified. Check before you go.`));
  const missing = [...(a.mustSee ?? []).filter((id) => !wish.some((p) => p.id === id) && !(a.skip ?? []).includes(id)), ...wish.filter((p) => !used.has(p.id)).map((p) => p.name)];
  if (ride && days[0] && days.some((d) => d.items.some((it) => it.travel.costTotal != null))) days[0].warnings.push(tx(`Toplu taşıma: ${fare!.card ?? "kart"} ile tek biniş ${ride} TL${a.student && fare!.busStudentTRY != null ? " (öğrenci)" : ""}, resmî tarife (${fare!.source}${fare!.fareDate ? `, ${fare!.fareDate}` : ""}). Aktarma ve şehirler arası yolculuk dahil değil.`, `Public transport: one ride ${ride} TL with ${fare!.card ?? "the city card"}${a.student && fare!.busStudentTRY != null ? " (student)" : ""}, official tariff (${fare!.source}${fare!.fareDate ? `, ${fare!.fareDate}` : ""}). Transfers and intercity trips not included.`));
  if (a.transport === "car" && days[0]) days[0].warnings.push(tx("Kendi aracınla: sürüş süreleri tahmin; yakıt ve otopark masrafı bilinmiyor, bütçeye eklenmedi.", "By car: drive times are estimates; fuel and parking costs are unknown and not in the budget."));
  if (missing.length && days[0]) days[0].warnings.push(tx(`Kaydettiğin ${missing.length} yer plana sığmadı (o günlerde kapalı, çok uzak ya da haritada bulunamadı)${wish.some((p) => !used.has(p.id)) ? `: ${wish.filter((p) => !used.has(p.id)).map((p) => km(base, p) > SAVED_KM ? `${p.name} (${Math.round(km(base, p))} km uzakta)` : p.name).join(", ")}` : ""}.`, `${missing.length} saved ${missing.length === 1 ? "place didn’t" : "places didn’t"} fit (closed those days, too far, or not found on the map)${wish.some((p) => !used.has(p.id)) ? `: ${wish.filter((p) => !used.has(p.id)).map((p) => km(base, p) > SAVED_KM ? `${p.name} (${Math.round(km(base, p))} km away)` : p.name).join(", ")}` : ""}.`));
  const costs = days.flatMap((d) => d.items).map((it) => it.cost);
  const verified = costs.filter((c) => c.status === "dogrulandi").reduce((s, c) => s + (c.total ?? 0), 0), estimated = costs.filter((c) => c.status !== "dogrulandi").reduce((s, c) => s + (c.total ?? 0), 0);
  // No exchange rate: euro-only tickets stay out of the TL total, so say their sum where the budget verdict is read.
  const eurOut = a.visitor === "foreign" && !fx ? days.flatMap((d) => d.items).reduce((s, it) => s + (it.cost.total == null ? (places.find((p) => p.id === it.placeId)?.official?.priceEUR ?? 0) * a.people : 0), 0) : 0;
  if (eurOut > 0 && days[0]) days[0].warnings.push(tx(`Bazı biletler yalnızca euro ile fiyatlı: toplam ${eurOut} € (${a.people} kişi). Bu tutar TL bütçeye eklenmedi.`, `Some tickets are priced only in euros: €${eurOut} in all (${a.people} people). This is not in the TL budget.`));
  // Unknown tickets and every ride's unknown fare are both left out of the sum, and both are counted.
  const unknown = days.flatMap((d) => d.items).filter((it) => it.kind !== "meal" && it.cost.total == null).length // a euro ticket with no rate has no TL amount either
    + days.flatMap((d) => d.items).filter((it) => it.travel.mode !== "walk" && it.travel.mode !== "car" && it.travel.costTotal == null).length; // car: one day-1 note instead
  return {
    days,
    base: { ...base, label: stay ? stay.name : city, zone: label(city), recommended: false },
    totals: { budgetTRY: a.budgetTRY, verifiedTRY: verified, estimatedTRY: estimated, unknownCount: unknown, savingsTRY: costs.reduce((s, c) => s + c.savingsTotal, 0), transportTRY: ((legs) => legs.some((tr) => tr.mode !== "walk" && tr.costTotal == null) ? null : legs.reduce((s, tr) => s + (tr.costTotal ?? 0), 0))(days.flatMap((d) => d.items.map((it) => it.travel))), overBudget: verified + estimated + days.flatMap((d) => d.items).reduce((s, it) => s + (it.travel.costTotal ?? 0), 0) > a.budgetTRY }, // known bus fares count too
    adjustments: [],
    museumCardNote: null,
  };
}
