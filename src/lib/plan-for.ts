import "server-only";
import { generatePlan } from "./engine";
import { getFares, getPlaces } from "./data";
import { findPlaces } from "./providers/overpass";
import { allCats, planProvince, type ProvincePlace } from "./province-plan";
import { getVenues } from "./venues";
import type { Answers, Plan, Zone } from "./types";

/** Both language versions of a plan: the reviewed İstanbul engine, or the OpenStreetMap planner for any other province. */
export async function plansFor(answers: Answers, at: Date, keepZones?: Zone[]): Promise<{ plan: Plan; planEn: Plan }> {
  const city = answers.city ?? "İstanbul";
  if (city === "İstanbul") {
    const places = getPlaces(), fares = getFares();
    return { plan: generatePlan(places, answers, fares, "tr", keepZones, at), planEn: generatePlan(places, answers, fares, "en", keepZones, at) };
  }
  // Interests first, meals last: a place tagged both goes in as the activity.
  const { places } = await findPlaces({ city }, allCats(answers));
  // The Keşfet food list (OSM + KTB) has more restaurants than the activity snapshot: they join as meal options.
  const have = new Set(places.map((p) => p.id));
  const food = getVenues().filter((v) => v.city === city && v.kind === "food" && v.type !== "Kafe" && v.lat != null && v.lng != null)
    .map((v) => ({ id: v.osm ? `osm-${v.osm.replace("/", "-")}` : `venue-${v.id}`, name: v.name.trim(), lat: v.lat!, lng: v.lng!, category: "restaurant", fastFood: v.type === "Fast food" }))
    .filter((v) => !have.has(v.id));
  const all: ProvincePlace[] = [...places, ...food];
  return { plan: planProvince(all, answers, city, "tr", at), planEn: planProvince(all, answers, city, "en", at) };
}
