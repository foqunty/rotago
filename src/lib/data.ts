import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Fares, Place } from "./types";

const dir = path.join(process.cwd(), "src", "data");
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));

export function getPlaces(): Place[] {
  return read<Place[]>("places.json");
}
export function getPlace(id: string): Place | null {
  return getPlaces().find((p) => p.id === id) ?? null;
}
export function getFares(): Fares {
  return read<Fares>("fares.json");
}
