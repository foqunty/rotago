import fs from "node:fs";
import { expect, it } from "vitest";
import { MUSEUM_CARD_PROVINCES } from "./museum-card";
import { allCats, planProvince, type ProvincePlace } from "./province-plan";
import type { Answers } from "./types";

it("the Müzekart province list matches the official data", () => {
  const sites = JSON.parse(fs.readFileSync("src/data/official-sites.json", "utf8")).sites as Record<string, { official: { museumCard: boolean | null } }>;
  const card = new Set(Object.entries(sites).filter(([, v]) => v.official.museumCard === true).map(([k]) => k));
  const prov = fs.readdirSync("src/data/places").filter((f) => /^TR-\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`src/data/places/${f}`, "utf8")) as { province: string; places: { id: string }[] })
    .filter((j) => j.places.some((p) => card.has(p.id))).map((j) => j.province);
  expect([...MUSEUM_CARD_PROVINCES].sort()).toEqual(prov.sort());
}, 60_000); // reads all 81 snapshots

it("a local visitor with Müzekart enters a Müzekart museum free, and the budget says it is verified", () => {
  const sites = JSON.parse(fs.readFileSync("src/data/official-sites.json", "utf8")).sites;
  const cats = allCats({ interests: ["tarih"] });
  const places = (JSON.parse(fs.readFileSync("src/data/places/TR-03.json", "utf8")).places as (ProvincePlace & { categories?: string[] })[])
    .flatMap(({ categories, ...p }) => { const c = cats.find((k) => (categories ?? [p.category]).includes(k)); return c ? [{ ...p, category: c, ...(sites[p.id] ?? {}) }] : []; });
  const a = { city: "Afyonkarahisar", startDate: "2026-12-22", days: 2, people: 2, group: "couple", budgetTRY: 8000, stay: "unknown", transport: "public", visitor: "local", student: false, museumCard: true, interests: ["tarih"], foodLevel: 2, vegetarian: false, evening: false, walking: "medium", startTime: "09:00", pace: "normal", mustSee: ["osm-way-1370713107"] } as Answers;
  const plan = planProvince(places, a, "Afyonkarahisar");
  const it2 = plan.days.flatMap((d) => d.items).find((x) => x.placeId === "osm-way-1370713107")!;
  expect(it2.cost).toMatchObject({ total: 0, status: "dogrulandi" });
  expect(it2.cost.note).toMatch(/Müzekart geçerli \(resmî sayfa\)/);
  const without = planProvince(places, { ...a, museumCard: false }, "Afyonkarahisar").days.flatMap((d) => d.items).find((x) => x.placeId === "osm-way-1370713107")!;
  expect(without.cost.status).toBe("bilinmiyor"); // no citizen price on the page: unknown, never guessed
});
