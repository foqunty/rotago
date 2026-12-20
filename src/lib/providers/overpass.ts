import "server-only";
import { cache as perRequest } from "react";
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES, category, categorize, categorizeAll, safeWebsite } from "../taxonomy";
import { PROVINCES, isoCode, type Province } from "../provinces";
import type { OfficialSite } from "../province-plan";
import { haversineKm } from "../engine";

// OpenStreetMap through the public Overpass API: keyless, free, ODbL (attribution "© OpenStreetMap katkıcıları" is shown).
// Fair-use policy: few, cached queries. Public instances tried in order: the main one answers 502 at once when full,
// the VK mirror is slow but was the only healthy one on 16.12.2026 (kumi.systems had a broken database).
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const TTL = 24 * 60 * 60_000;
const ALL_KEYS = CATEGORIES.map((c) => c.key);
const MAX = 300;

export interface Place {
  id: string; name: string; nameEn?: string; wikidata?: string; lat: number; lng: number; category: string;
  address: string | null; phone: string | null; website: string | null; openingHours: string | null; categories?: string[];
  osmUrl: string; official?: OfficialSite;
}
export type Where = { city: Province; district?: string } | { lat: number; lng: number; radius: number };
// muze.gov.tr pages matched to OSM ids by scripts/official-sites.mjs: their official hours replace the OSM ones.
const OFFICIAL: Record<string, { openingHours: string; official: OfficialSite }> = (() => { try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "official-sites.json"), "utf8")).sites; } catch { return {}; } })();
const withOfficial = <T extends Place>(p: T): T => (OFFICIAL[p.id] ? { ...p, ...OFFICIAL[p.id] } : p);
export interface PlacesResult { places: Place[]; provider: "openstreetmap"; fetchedAt: string; cached: boolean; snapshot?: boolean }

// shortcut: in-memory per server instance; a Supabase table would share the cache across instances when traffic grows.
const cache = new Map<string, { at: number; data: Promise<Place[]> }>();

const q = (s: string) => s.replace(/["\\]/g, "");
export function buildQuery(where: Where, cats: string[]): string {
  const sel = cats.flatMap((k) => category(k)!.osm);
  let scope: string, head = "";
  if ("city" in where) {
    head = `area["ISO3166-2"="${isoCode(where.city)}"]["admin_level"="4"]->.il;`;
    if (where.district) { head += `rel(area.il)["boundary"="administrative"]["admin_level"="6"]["name"="${q(where.district)}"];map_to_area->.a;`; scope = "(area.a)"; }
    else scope = "(area.il)";
  } else scope = `(around:${Math.round(where.radius)},${where.lat.toFixed(5)},${where.lng.toFixed(5)})`;
  return `[out:json][timeout:50];${head}(${sel.map((s) => `nwr${s}["name"]${scope};`).join("")});out center tags ${MAX};`;
}

function normalize(els: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[], cats: string[]): Place[] {
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const e of els) {
    const t = e.tags ?? {};
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    const cat = categorize(t, cats);
    if (!t.name || lat == null || lng == null || !cat) continue;
    const dup = `${t.name.toLocaleLowerCase("tr")}|${lat.toFixed(3)}|${lng.toFixed(3)}`; // same place mapped as node and building
    if (seen.has(dup)) continue;
    seen.add(dup);
    const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    out.push({
      id: `osm-${e.type}-${e.id}`, name: t.name, lat, lng, category: cat, categories: categorizeAll(t, ALL_KEYS), // museum opt-in and budget fallbacks need every membership
      address: [street, t["addr:district"] ?? t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || null,
      phone: t.phone ?? t["contact:phone"] ?? null,
      website: safeWebsite(t.website ?? t["contact:website"]),
      openingHours: t.opening_hours ?? null,
      wikidata: t.wikidata, // live search too: the Bugün planner prefers parks people know
      osmUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
    });
  }
  return out;
}

async function run(query: string, cats: string[]): Promise<Place[]> {
  // All mirrors at once, first good answer wins: in turn, a 53 s overpass-api.de used up the whole budget before the 28 s mirror was tried.
  const stop = new AbortController(), timer = AbortSignal.timeout(50_000); // the route (60 s) still answers with a message
  const one = async (url: string) => {
    const r = await fetch(url, { method: "POST", body: new URLSearchParams({ data: query }), headers: { "User-Agent": "RotaGo/1.0 (trip planner)" }, signal: AbortSignal.any([stop.signal, timer]), cache: "no-store" });
    if (!r.ok) throw new Error(`overpass ${r.status}`);
    const j = await r.json().catch(() => null); // broken mirrors answer 200 with an HTML error page
    // A timed-out query still answers 200, with a "remark" and no elements: that is an error, not "no places".
    if (!j?.elements || j.remark) throw new Error(`overpass: ${j?.remark ?? "bad body"}`);
    return normalize(j.elements, cats);
  };
  try { return await Promise.any(ENDPOINTS.map(one)); }
  catch (e) { throw (e as AggregateError).errors?.[0] ?? new Error("overpass unavailable"); }
  finally { stop.abort(); } // the slower mirrors are cancelled
}

/** Every place of a province's weekly snapshot, official hours merged in (Keşfet outside İstanbul). Missing file = []. */
export const provincePlaces = perRequest((city: Province): (Place & { categories?: string[] })[] => {
  try {
    const f = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "places", `${isoCode(city)}.json`), "utf8"));
    return (f.places as (Place & { categories?: string[] })[]).map((p) => withOfficial(p)); // categories kept: a pizzeria is also a restaurant
  } catch { return []; }
}); // one read per request: the place page asks for metadata and body

let byId: Map<string, Province> | undefined;
/** One snapshot place by its id ("osm-node-123"), with its province: the in-app page for places outside the İstanbul catalogue. */
export function snapshotPlace(id: string): { place: Place & { categories?: string[] }; city: Province } | null {
  if (!byId) {
    byId = new Map();
    for (const c of PROVINCES) for (const p of provincePlaces(c)) byId.set(p.id, c);
  }
  const city = byId.get(id);
  const place = city && provincePlaces(city).find((p) => p.id === id);
  return place && city ? { place, city } : null;
}

// Weekly snapshot from scripts/refresh-places.mjs; a whole province is too slow to ask live on a busy day.
function snapshot(city: Province, cats: string[]): PlacesResult | null {
  try {
    const f = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "places", `${isoCode(city)}.json`), "utf8"));
    const rows = f.places as (Place & { categories?: string[] })[];
    const places = rows.flatMap(({ categories, ...p }) => { const own = categories ?? [p.category], c = cats.find((k) => own.includes(k)); /* asked-for order, like live search */ return c ? [withOfficial({ ...p, category: c, categories: own })] : []; }); // all memberships: museums stay opt-in in the planner
    return { places, provider: "openstreetmap", fetchedAt: f.fetchedAt, cached: true, snapshot: true };
  } catch { return null; }
}

export async function findPlaces(where: Where, cats: string[]): Promise<PlacesResult> {
  // Snapshots hold activities only (stays come from the venues list / live), so a stay search always goes live.
  if ("city" in where && !where.district && !cats.some((k) => category(k)?.group === "stay")) { const s = snapshot(where.city, cats); if (s) return s; }
  const query = buildQuery(where, cats);
  const hit = cache.get(query);
  const ttl = "city" in where ? TTL : 10 * 60_000; // a location query is held at most 10 minutes (privacy page)
  if (hit && Date.now() - hit.at < ttl) return { places: (await hit.data).map(withOfficial), provider: "openstreetmap", fetchedAt: new Date(hit.at).toISOString(), cached: true };
  const entry = { at: Date.now(), data: run(query, cats) }; // concurrent identical requests share one call
  cache.set(query, entry);
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  try { return { places: (await entry.data).map(withOfficial), provider: "openstreetmap", fetchedAt: new Date(entry.at).toISOString(), cached: false }; }
  catch (e) {
    cache.delete(query);
    // Public mirrors are often full ("at capacity", 502/504): a near-me search falls back to the weekly snapshot around the point.
    if ("lat" in where && !cats.some((k) => category(k)?.group === "stay")) {
      const near = PROVINCES.flatMap((c) => snapshot(c, cats) ?? { places: [] as Place[], fetchedAt: "" }).flatMap((r) => r.places.map((p) => ({ p, at: r.fetchedAt })))
        .filter(({ p }) => haversineKm(where, p) * 1000 <= where.radius);
      if (near.length) return { places: near.map(({ p }) => p), provider: "openstreetmap", fetchedAt: near[0].at, cached: true, snapshot: true };
    }
    throw e;
  }
}
