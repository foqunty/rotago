import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Zone } from "./types";

// Lives apart from places.json so the trip engine never routes to hotels or bars.
export interface Venue {
  id: string; name: string; kind: "stay" | "food" | "fun"; type: string; zone: Zone; district: string;
  lat: number; lng: number; website: string | null; stars: number | null; osm: string; checkedAt: string;
}
export interface Transport {
  airport: { from: string; to: string; by: string; priceTRY: number | null }[];
  airportSource: string; airportCheckedAt: string; airportNotes: string;
  electronic: { rides: [number, number][]; source: string; checkedAt: string };
  transfers: { full: number[]; student: number[]; source: string; checkedAt: string };
  ferries: { lines: [string, number, number][]; source: string; checkedAt: string };
}
const dir = path.join(process.cwd(), "src", "data");
export const getVenues = (): Venue[] => JSON.parse(fs.readFileSync(path.join(dir, "venues.json"), "utf8"));
export const getTransport = (): Transport => JSON.parse(fs.readFileSync(path.join(dir, "transport.json"), "utf8"));
