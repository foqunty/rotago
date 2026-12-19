import { describe, expect, it } from "vitest";
import { planLocal, surprise, travel, tonightMinutes } from "./local";

const P = (id: string, category: string, lat: number, lng: number) => ({ id, name: id, category, lat, lng });
// Small made-up grid around Gaziantep's centre (test fixture, not real places).
const places = [
  P("cafe1", "cafe", 37.066, 37.383), P("cafe2", "cafe", 37.07, 37.39),
  P("bowl1", "bowling", 37.06, 37.38), P("park1", "park", 37.065, 37.37),
  P("mus1", "museum", 37.064, 37.381), P("kart1", "karting", 37.1, 37.4),
];

describe("planLocal", () => {
  it("uses only the chosen categories (no museum unless asked)", () => {
    const p = planLocal({ places, wants: ["cafe", "park"], who: "couple", budget: 2, minutes: 180 });
    expect(p.stops.length).toBeGreaterThan(0);
    expect(p.stops.every((s) => ["cafe", "park"].includes(s.place.category))).toBe(true);
  });
  it("a 3-hour outing gets one meal, then cafe or dessert, never two meals back to back", () => {
    const food = [P("kebab1", "local", 37.066, 37.383), P("burger1", "burger", 37.067, 37.384), P("cafe9", "cafe", 37.068, 37.385), P("tatli1", "dessert", 37.069, 37.386)];
    const p = planLocal({ places: food, wants: ["local", "burger", "cafe", "dessert"], who: "friends", budget: 3, minutes: 180 });
    const meals = p.stops.filter((s) => ["local", "burger"].includes(s.place.category));
    expect(meals).toHaveLength(1);
    expect(p.stops.length).toBeGreaterThan(1);
  });
  it("fits the time: a 30-minute plan has one shortened stop", () => {
    const p = planLocal({ places, wants: ["cafe", "bowling"], who: "friends", budget: 3, minutes: 30 });
    expect(p.stops).toHaveLength(1);
    expect(p.usedMinutes[0]).toBeLessThanOrEqual(30);
  });
  it("drops categories over budget and says so", () => {
    const p = planLocal({ places, wants: ["karting", "cafe"], who: "friends", budget: 1, minutes: 240 });
    expect(p.dropped).toEqual(["karting"]);
    expect(p.stops.some((s) => s.place.category === "karting")).toBe(false);
  });
  it("company changes the order", () => {
    const family = planLocal({ places, wants: ["cafe", "bowling"], who: "family", budget: 3, minutes: 600 });
    const solo = planLocal({ places, wants: ["cafe", "bowling"], who: "solo", budget: 3, minutes: 600 });
    expect(family.stops[0].place.category).toBe("bowling");
    expect(solo.stops[0].place.category).toBe("cafe");
  });
  it("weekend gives two days without repeating a place", () => {
    const p = planLocal({ places, wants: ["cafe", "park", "bowling"], who: "family", budget: 3, minutes: 200, days: 2 });
    const ids = p.stops.map((s) => s.place.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(p.usedMinutes).toHaveLength(2);
  });
  it("surprise never picks culture or stays, and respects budget", () => {
    for (let s = 1; s < 20; s++) {
      const cats = surprise("friends", 1, s);
      expect(cats.length).toBeGreaterThan(0);
      expect(cats.some((k) => ["museum", "historic", "gallery", "hotel"].includes(k))).toBe(false);
    }
  });
  it("with a start point the first stop includes the trip there", () => {
    const p = planLocal({ places, wants: ["karting"], who: "friends", budget: 3, minutes: 120, start: { lat: 37.06, lng: 37.38 } });
    expect(p.stops[0].travelMin).toBeGreaterThan(0);
  });
  it("near me + 30 min: the first stop is shortened by the walk, not dropped", () => {
    const p = planLocal({ places, wants: ["cafe"], who: "solo", budget: 2, minutes: 30, start: { lat: 37.064, lng: 37.381 } });
    expect(p.stops).toHaveLength(1);
    expect(p.stops[0].travelMin + p.stops[0].minutes).toBeLessThanOrEqual(30);
  });
  it("a later stop is never squeezed into the minutes left", () => {
    const p = planLocal({ places, wants: ["cafe", "bowling"], who: "family", budget: 3, minutes: 100 });
    for (const s of p.stops.slice(1)) expect(s.minutes).toBe(s.place.category === "cafe" ? 45 : 90);
  });
  it("without a start point, places far from the average still get planned", () => {
    const spread = [P("a", "cafe", 37.0, 37.0), P("b", "cafe", 37.6, 37.6)]; // ~85 km apart
    expect(planLocal({ places: spread, wants: ["cafe"], who: "solo", budget: 2, minutes: 60 }).stops).toHaveLength(1);
  });
  it("never plans two places with the same name", () => {
    const twin = [P("a", "park", 41.0, 39.7), { ...P("b", "park", 41.001, 39.7), name: P("a", "park", 0, 0).name }];
    expect(planLocal({ places: twin, wants: ["park"], who: "solo", budget: 0, minutes: 180 }).stops).toHaveLength(1);
  });
  it("walks short hops and rides long ones", () => {
    expect(travel(1).mode).toBe("walk");
    expect(travel(5).mode).toBe("ride");
  });
});

describe("planLocal with several categories per place and opening hours", () => {
  const m = (id: string, cats: string[], lat: number, lng: number, openingHours: string | null = null) => ({ id, name: id, category: cats[0], categories: cats, lat, lng, openingHours });
  it("a museum that is also a historic site stays out unless museums are chosen", () => {
    const p = planLocal({ places: [m("ship", ["museum", "historic"], 37.06, 37.38), m("castle", ["historic"], 37.061, 37.381)], wants: ["historic"], who: "friends", budget: 0, minutes: 540 });
    expect(p.stops.map((s) => s.place.id)).toEqual(["castle"]);
  });
  it("a cheap pizzeria that is also a restaurant stays in when restaurant is ticked first but over budget", () => {
    const p = planLocal({ places: [m("pz", ["restaurant", "pizza"], 37.06, 37.38)], wants: ["restaurant", "pizza"], who: "friends", budget: 1, minutes: 120 });
    expect(p.stops.map((s) => [s.place.id, s.place.category])).toEqual([["pz", "pizza"]]);
  });
  it("skips a place the open() check rejects and takes the next one", () => {
    const p = planLocal({ places: [m("closed", ["park"], 37.06, 37.38), m("open", ["park"], 37.062, 37.382)], wants: ["park"], who: "friends", budget: 0, minutes: 60, open: (pl) => pl.id !== "closed" });
    expect(p.stops.map((s) => s.place.id)).toEqual(["open"]);
  });
});

it("finds an open place even when the nearest 12 are closed", () => {
  const ps = Array.from({ length: 20 }, (_, k) => ({ id: `c${k}`, name: `c${k}`, category: "cafe", lat: 37.06 + k * 0.001, lng: 37.38 }));
  const p = planLocal({ places: ps, wants: ["cafe"], who: "friends", budget: 2, minutes: 60, open: (pl) => pl.id === "c15" });
  expect(p.stops.map((s) => s.place.id)).toEqual(["c15"]);
});

describe("planLocal centre and missing", () => {
  it("starts in the town centre, not at a far outlier, and says what it left out", async () => {
    const { planLocal } = await import("./local");
    const town = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, name: `Cafe ${i}`, lat: 39.92 + i * 0.001, lng: 32.85, category: "cafe" }));
    const far = { id: "far", name: "Airport Restaurant", lat: 40.1, lng: 32.99, category: "restaurant" };
    const p = planLocal({ places: [far, { id: "near", name: "Lokanta", lat: 39.925, lng: 32.851, category: "restaurant" }, ...town], wants: ["restaurant", "bowling", "cafe"], who: "friends", budget: 3, minutes: 180, seed: 1 });
    expect(p.stops[0].place.id).not.toBe("far");
    expect(p.missing).toContain("bowling");
    // Nothing wanted near the centre (beaches far out): the nearest still makes a plan instead of an empty one.
    const only = planLocal({ places: [far, ...town], wants: ["restaurant"], who: "friends", budget: 3, minutes: 180, seed: 1 });
    expect(only.stops[0]?.place.id).toBe("far");
  });
});

describe("tonightMinutes", () => {
  it("never runs past 23:00 except for a 15-minute floor", () => {
    expect(tonightMinutes(new Date("2026-12-16T19:45:00Z"))).toBe(15); // 22:45 Istanbul
    expect(tonightMinutes(new Date("2026-12-16T15:00:00Z"))).toBe(300); // 18:00 Istanbul
  });
  it("prefers a known park over a nearer neighbourhood park, and falls back to it when no known park is near", () => {
    const start = { lat: 41.0488, lng: 28.9517 };
    const small = P("Çıksalın Parkı", "park", 41.0488, 28.9517), known = { ...P("Gülhane Parkı", "park", 41.0129, 28.9813), wikidata: "Q1" };
    expect(planLocal({ places: [small, known], wants: ["park"], who: "couple", budget: 1, minutes: 120, start }).stops[0].place.name).toBe("Gülhane Parkı");
    expect(planLocal({ places: [small], wants: ["park"], who: "couple", budget: 1, minutes: 120, start }).stops[0].place.name).toBe("Çıksalın Parkı");
  });
});
