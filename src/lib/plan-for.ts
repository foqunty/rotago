import "server-only";
import { generatePlan } from "./engine";
import { getFares, getPlaces } from "./data";
import { findPlaces } from "./providers/overpass";
import { allCats, planProvince } from "./province-plan";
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
  return { plan: planProvince(places, answers, city, "tr", at), planEn: planProvince(places, answers, city, "en", at) };
}
