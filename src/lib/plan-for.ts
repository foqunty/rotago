import "server-only";
import { generatePlan } from "./engine";
import { getFares, getPlaces } from "./data";
import { findPlaces, provincePlaces } from "./providers/overpass";
import { allCats, planProvince, type PlanExtras, type ProvincePlace } from "./province-plan";
import { getVenues } from "./venues";
import { eurTry } from "./fx";
import type { Answers, Plan, Zone } from "./types";

/** Both language versions of a plan: the reviewed İstanbul engine, or the OpenStreetMap planner for any other province. */
export async function plansFor(answers: Answers, at: Date, keepZones?: Zone[]): Promise<{ plan: Plan; planEn: Plan }> {
  const city = answers.city ?? "İstanbul";
  if (city === "İstanbul") {
    const places = getPlaces(), fares = getFares(), fx = answers.visitor === "foreign" ? await eurTry() : null;
    return { plan: generatePlan(places, answers, fares, "tr", keepZones, at, fx), planEn: generatePlan(places, answers, fares, "en", keepZones, at, fx) };
  }
  // Interests first, meals last: a place tagged both goes in as the activity.
  const found = (await findPlaces({ city }, allCats(answers))).places;
  // OSM tags some parks as amusement parks too ("Kumarlı Parkı": themepark + park): the planner skips those in winter whatever category they came in as.
  const fun = new Set(provincePlaces(city).filter((p) => p.categories?.includes("themepark")).map((p) => p.id));
  const places = found.map((p) => (fun.has(p.id) || p.categories?.includes("themepark") ? { ...p, amusement: true } : p));
  // The Keşfet food list (OSM + KTB) has more restaurants than the activity snapshot: they join as meal options.
  const have = new Set(places.map((p) => p.id));
  const food = getVenues().filter((v) => v.city === city && v.kind === "food" && v.type !== "Kafe" && v.lat != null && v.lng != null)
    .map((v) => ({ id: v.osm ? `osm-${v.osm.replace("/", "-")}` : `venue-${v.id}`, name: v.name.trim(), lat: v.lat!, lng: v.lng!, category: "restaurant", fastFood: v.type === "Fast food" }))
    .filter((v) => !have.has(v.id));
  // A saved place outside the asked-for categories still has to be in the list to be planned.
  const ids = new Set(places.map((p) => p.id)), wanted = new Set((answers as Answers & PlanExtras).mustSeeIds ?? []);
  const saved = wanted.size ? provincePlaces(city).filter((p) => wanted.has(p.id) && !ids.has(p.id)) : [];
  const all: ProvincePlace[] = [...places, ...saved, ...food];
  const fx = answers.visitor === "foreign" ? await eurTry() : null; // only foreign visitors see euro prices
  return { plan: planProvince(all, answers, city, "tr", at, fx), planEn: planProvince(all, answers, city, "en", at, fx) };
}
