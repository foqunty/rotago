import { getPlaces } from "./data";

const OSM_ID = /^osm-(node|way|relation)-\d{1,15}$/;
/** Must-see ids a request may carry: İstanbul catalog ids, or saved OSM places elsewhere (the province planner ignores ids it doesn't have). */
export function cleanMustSee(ids: string[], istanbul: boolean): string[] {
  if (!istanbul) return [...new Set(ids.filter((id) => OSM_ID.test(id)))].slice(0, 6);
  const known = new Set(getPlaces().map((p) => p.id));
  return [...new Set(ids.filter((id) => known.has(id)))].slice(0, 6);
}
