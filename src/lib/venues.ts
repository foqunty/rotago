import "server-only";
import fs from "node:fs";
import path from "node:path";

// Lives apart from places.json so the trip engine never routes to hotels or bars. Built by scripts/refresh-venues.mjs.
export interface Venue {
  id: string; name: string; kind: "stay" | "food" | "fun"; type: string; city: string | null; district: string | null;
  lat: number | null; lng: number | null; website: string | null; stars: number | null;
  alcohol: true | null; // only set when known (bars, pubs, meyhanes, OSM tags); null means no data, not "alcohol-free"
  osm: string | null; ktb: string | null; checkedAt: string;
}
export interface Transport {
  airport: { from: string; to: string; by: string; priceTRY: number | null }[];
  airportSource: string; airportCheckedAt: string; airportNotes: string;
  electronic: { rides: [number, number][]; source: string; checkedAt: string };
  transfers: { full: number[]; student: number[]; source: string; checkedAt: string };
  ferries: { lines: [string, number, number][]; source: string; checkedAt: string };
}
const dir = path.join(process.cwd(), "src", "data");
let cache: { mtime: number; data: Venue[] } | null = null;
// ~15k rows: parse once per file version instead of on every request.
export function getVenues(): Venue[] {
  const f = path.join(dir, "venues.json");
  const mtime = fs.statSync(f).mtimeMs;
  if (cache?.mtime !== mtime) cache = { mtime, data: JSON.parse(fs.readFileSync(f, "utf8")) };
  return cache.data;
}
export const getTransport = (): Transport => JSON.parse(fs.readFileSync(path.join(dir, "transport.json"), "utf8"));
