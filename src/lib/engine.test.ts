import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { generatePlan, openWindow, priceFor, travel, weekdayOf } from "./engine";
import type { Answers, Fares, Place } from "./types";

// Test fixture only — invented values, never shipped to users.
const H = (o: string, c: string, closed: string[] = []) => {
  const d = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((k) => [k, closed.includes(k) ? null : [o, c]]));
  return { ...d, lastEntryMinutesBeforeClose: 60, source: "test", checkedAt: "2026-12-15" } as Place["hours"];
};
const P = (id: string, zone: Place["zone"], lat: number, lng: number, extra: Partial<Place> = {}): Place => ({
  id, name: id, category: "museum", zone, district: "x", address: null, lat, lng, description: "", interests: ["tarih"],
  indoor: true, familyFriendly: true, visitMinutes: 90, hours: H("09:00", "18:00"), website: null, phone: null,
  price: { free: false, adultLocalTRY: 500, adultForeignTRY: 1500, studentTRY: 100, museumCardValid: true, source: "test", checkedAt: "2026-12-15" },
  ...extra,
});
const places: Place[] = [
  P("m1", "tarihi-yarimada", 41.008, 28.978),
  P("m2", "tarihi-yarimada", 41.011, 28.983, { hours: H("09:00", "18:00", ["tue"]) }),
  P("m3", "tarihi-yarimada", 41.016, 28.970, { interests: ["alisveris"], price: { free: true, adultLocalTRY: null, adultForeignTRY: null, studentTRY: null, museumCardValid: null, source: "t", checkedAt: "t" } }),
  P("m4", "tarihi-yarimada", 41.013, 28.981, { category: "park", interests: ["doga"], price: { free: true, adultLocalTRY: null, adultForeignTRY: null, studentTRY: null, museumCardValid: null, source: "t", checkedAt: "t" } }),
  P("b1", "beyoglu", 41.025, 28.974, { category: "viewpoint", interests: ["manzara", "fotograf"], hours: H("09:00", "23:00") }),
  P("b2", "beyoglu", 41.031, 28.976, { category: "street", interests: ["alisveris", "eglence"], hours: null, price: null }),
  P("b3", "beyoglu", 41.034, 28.982, { interests: ["sanat"], price: { free: false, adultLocalTRY: 700, adultForeignTRY: 700, studentTRY: null, museumCardValid: false, source: "t", checkedAt: "t" } }),
  P("k1", "kadikoy-uskudar", 40.987, 29.025, { category: "park", interests: ["doga", "manzara"], familyFriendly: true, price: { free: true, adultLocalTRY: null, adultForeignTRY: null, studentTRY: null, museumCardValid: null, source: "t", checkedAt: "t" } }),
  P("k2", "kadikoy-uskudar", 41.021, 29.004, { category: "entertainment", interests: ["eglence"], familyFriendly: false, hours: H("12:00", "23:59") }),
  P("f1", "tarihi-yarimada", 41.010, 28.975, { category: "food", priceLevel: 1, vegetarian: true, interests: ["yemek"], price: null, hours: H("08:00", "22:00") }),
  P("f2", "beyoglu", 41.028, 28.975, { category: "food", priceLevel: 2, vegetarian: false, interests: ["yemek"], price: null, hours: H("11:00", "23:00") }),
  P("f3", "kadikoy-uskudar", 40.990, 29.026, { category: "food", priceLevel: 1, vegetarian: true, interests: ["yemek"], price: null, hours: H("10:00", "23:00") }),
  P("f4", "tarihi-yarimada", 41.012, 28.979, { category: "food", priceLevel: 3, vegetarian: true, interests: ["yemek"], price: null, hours: H("12:00", "23:00") }),
];
const fares: Fares = {
  istanbulkartFullTRY: 30, istanbulkartStudentTRY: 15, fareSource: "t",
  taxi: { openingTRY: 50, perKmTRY: 40, minimumTRY: 200, source: "t" },
  museumCard: { priceTRY: 1000, studentPriceTRY: 200, source: "t" },
};
const base: Answers = {
  startDate: "2026-12-21", days: 2, people: 2, group: "friends", budgetTRY: 20000, stay: "tarihi-yarimada",
  transport: "public", visitor: "local", student: false, museumCard: false, interests: ["tarih"], foodLevel: 2,
  vegetarian: false, evening: false, walking: "medium", startTime: "09:00", pace: "normal", mustSee: [],
};

const sig = (a: Answers) => { const p = generatePlan(places, a, fares); return JSON.stringify([p.days.map((d) => d.items.map((i) => `${i.placeId}@${i.start}`)), p.totals]); };

// Plans skip the past when a trip starts today: freeze the clock before every fixture date.
beforeAll(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-01T06:00:00Z")); });
afterAll(() => { vi.useRealTimers(); });

describe("engine", () => {
  it("never schedules a place on its closed weekday", () => {
    const tue = "2026-12-22";
    expect(weekdayOf(tue)).toBe("tue");
    expect(openWindow(places[1], "tue")).toBeNull();
    const plan = generatePlan(places, { ...base, startDate: tue, days: 1, mustSee: ["m2"] }, fares);
    expect(plan.days[0].items.map((i) => i.placeId)).not.toContain("m2");
    expect(plan.days[0].warnings.join(" ")).toMatch(/kapalı/);
  });

  it("student free weekday, foreign student price, and map-only 'free' are told apart", () => {
    const pr = { ...places[0].price!, studentFreeDay: "wed" as const, studentForeignTRY: 650 };
    const pl = { ...places[0], price: pr };
    expect(priceFor(pl, { ...base, student: true }, "2026-12-23").total).toBe(0); // Wednesday
    expect(priceFor(pl, { ...base, student: true }, "2026-12-22").total).toBe(200); // Tuesday: local student price
    expect(priceFor(pl, { ...base, student: true, visitor: "foreign" }, "2026-12-22").total).toBe(1300);
    const mapFree = { ...places[2], price: { ...places[2].price!, source: "https://nominatim.openstreetmap.org/search?q=x" } };
    expect(priceFor(mapFree, base).status).toBe("tahmin");
    expect(priceFor(places[2], base).status).toBe("dogrulandi");
  });

  it("student, museum card and visitor type change prices from data only", () => {
    expect(priceFor(places[0], base).total).toBe(1000);
    expect(priceFor(places[0], { ...base, student: true }).total).toBe(200);
    expect(priceFor(places[0], { ...base, student: true }).savingsTotal).toBe(800);
    expect(priceFor(places[0], { ...base, museumCard: true }).total).toBe(0);
    expect(priceFor(places[0], { ...base, visitor: "foreign" }).total).toBe(3000);
    expect(priceFor(places[5], base).status).toBe("bilinmiyor");
    expect(priceFor(places[9], base).status).toBe("tahmin");
  });

  it("respects start time, opening hours and keeps items in order", () => {
    const plan = generatePlan(places, { ...base, startTime: "08:00" }, fares);
    for (const d of plan.days) {
      let prev = "00:00";
      for (const it of d.items) {
        expect(it.start >= prev).toBe(true);
        prev = it.end;
      }
      const firstVisit = d.items.find((i) => i.kind === "visit" && i.hoursVerified);
      if (firstVisit) expect(firstVisit.start >= "09:00").toBe(true);
    }
  });

  it("verified stops carry their hours source and check date, unverified ones none", () => {
    const items = generatePlan(places, base, fares).days.flatMap((d) => d.items);
    expect(items.some((i) => i.hoursVerified)).toBe(true);
    for (const i of items) {
      if (i.hoursVerified) { expect(i.hoursSource).toBe("test"); expect(i.hoursCheckedAt).toBe("2026-12-15"); }
      else expect(i.hoursSource).toBeUndefined();
    }
  });

  it("swapping a stop removes it and keeps each day's district", () => {
    const before = generatePlan(places, base, fares);
    const gone = before.days[0].items.filter((i) => i.kind !== "meal")[0].placeId;
    const again = generatePlan(places, { ...base, skip: [gone] }, fares, "tr", before.days.map((d) => d.zone));
    expect(again.days.flatMap((d) => d.items).map((i) => i.placeId)).not.toContain(gone);
    expect(again.days.map((d) => d.zone)).toEqual(before.days.map((d) => d.zone));
    expect(again.days[0].items.length).toBeGreaterThan(0);
  });

  it("must-see places are included", () => {
    const plan = generatePlan(places, { ...base, interests: ["doga"], mustSee: ["b3"] }, fares);
    expect(plan.days.flatMap((d) => d.items).map((i) => i.placeId)).toContain("b3");
  });

  it("vegetarian filter only picks vegetarian restaurants", () => {
    const plan = generatePlan(places, { ...base, vegetarian: true, foodLevel: 3 }, fares);
    const meals = plan.days.flatMap((d) => d.items).filter((i) => i.kind === "meal");
    expect(meals.length).toBeGreaterThan(0);
    for (const m of meals) expect(places.find((p) => p.id === m.placeId)!.vegetarian).toBe(true);
  });

  it("budget cut removes paid places, never invents lower prices", () => {
    const rich = generatePlan(places, base, fares);
    const poor = generatePlan(places, { ...base, budgetTRY: 1500 }, fares);
    expect(poor.adjustments.length).toBeGreaterThan(0);
    for (const it of poor.days.flatMap((d) => d.items)) {
      const p = places.find((x) => x.id === it.placeId)!;
      if (it.cost.status === "dogrulandi" && it.kind !== "meal") expect(it.cost.total).toBe(priceFor(p, base).total);
    }
    expect(poor.totals.verifiedTRY).toBeLessThanOrEqual(rich.totals.verifiedTRY);
  });

  it("10 personas give 10 different plans", () => {
    const personas: Answers[] = [
      { ...base, group: "solo", people: 1, student: true },
      { ...base, group: "friends", people: 4, student: true, interests: ["eglence", "yemek"], evening: true },
      { ...base, group: "couple", interests: ["manzara", "fotograf"], evening: true },
      { ...base, group: "family", people: 4, interests: ["doga"], pace: "relaxed" },
      { ...base, visitor: "foreign", interests: ["tarih", "kultur"] },
      { ...base, budgetTRY: 1200, interests: ["tarih", "doga"] },
      { ...base, budgetTRY: 100000, transport: "taxi", foodLevel: 3, pace: "packed" },
      { ...base, walking: "low", transport: "taxi", pace: "relaxed" },
      { ...base, interests: ["yemek"], foodLevel: 3, vegetarian: true },
      { ...base, interests: ["eglence"], evening: true, stay: "kadikoy-uskudar", startTime: "11:00" },
    ];
    const sigs = new Set(personas.map(sig));
    expect(sigs.size).toBe(10);
  });

  it("stay zone changes the first day and the start point", () => {
    const a = generatePlan(places, { ...base, stay: "beyoglu", days: 2, interests: ["tarih", "manzara"] }, fares);
    expect(a.days[0].zone).toBe("beyoglu");
    expect(a.base.zone).toBe("beyoglu");
    const u = generatePlan(places, { ...base, stay: "unknown" }, fares);
    expect(u.base.recommended).toBe(true);
  });

  it("a must-see in another zone goes to day 1 (the free preview) rather than behind the paywall", () => {
    const a = generatePlan(places, { ...base, stay: "beyoglu", days: 2, mustSee: ["m1"] }, fares);
    expect(a.days[0].items.some((it) => it.placeId === "m1")).toBe(true);
  });
});

describe("language", () => {
  it("English plan has the same stops and times, only the texts change", () => {
    const tr = generatePlan(places, base, fares);
    const en = generatePlan(places, base, fares, "en");
    const shape = (p: typeof tr) => JSON.stringify([p.days.map((d) => d.items.map((i) => [i.placeId, i.start, i.cost.total])), p.totals]);
    expect(shape(en)).toBe(shape(tr));
    expect(en.days[0].items[0].reason).not.toBe(tr.days[0].items[0].reason);
    expect(generatePlan(places, base, fares).days[0].items[0].reason).toBe(tr.days[0].items[0].reason); // language doesn't leak
  });
});

describe("Codex findings", () => {
  it("a must-see from another zone that doesn't fit in 1 day is reported, not dropped silently", () => {
    const plan = generatePlan(places, { ...base, days: 1, mustSee: ["m1", "k1"] }, fares);
    const placed = plan.days.flatMap((d) => d.items.map((i) => i.placeId));
    const missing = ["m1", "k1"].filter((id) => !placed.includes(id));
    for (const id of missing) expect(plan.days[0].warnings.some((x) => x.includes(id))).toBe(true); // day one: shown in the free preview too
  });
  it("an evening stop never starts before 19:00", () => {
    for (let d = 1; d <= 6; d++) {
      const plan = generatePlan(places, { ...base, days: d, evening: true, pace: "relaxed" }, fares);
      for (const it of plan.days.flatMap((x) => x.items).filter((i) => i.kind === "evening")) expect(it.start >= "19:00").toBe(true);
    }
  });

  it("a place closed on a religious holiday is not planned that day", () => {
    const bayram = places.map((p) => p.id === "m1" ? { ...p, hours: { ...p.hours!, closedOn: ["ramazan-1"] } } : p);
    const on = (d: string) => generatePlan(bayram, { ...base, startDate: d, days: 1, mustSee: ["m1"] }, fares).days[0].items.some((i) => i.placeId === "m1");
    expect(on("2027-03-09")).toBe(false); // Ramazan Bayramı 1. gün (Diyanet)
    expect(on("2027-03-12")).toBe(true);
  });

  it("a trip that starts today late in the evening never schedules the past", () => {
    const at = new Date("2026-12-21T17:30:00Z"); // 20:30 in Istanbul
    const d0 = generatePlan(places, base, fares, "tr", undefined, at).days[0];
    expect(d0.items.every((i) => i.start >= "21:00")).toBe(true);
    expect(d0.items.every((i) => i.end <= "22:00")).toBe(true); // nothing runs past the day end, no lunch at midnight
    expect(d0.warnings.join(" ")).toMatch(/geç/);
  });

  it("planned at 16:00 today: no lunch and no missing-lunch warning", () => {
    const d0 = generatePlan(places, base, fares, "tr", undefined, new Date("2026-12-21T13:00:00Z")).days[0]; // 16:00 Istanbul
    expect(d0.items.some((i) => i.kind === "meal" && i.start < "17:00")).toBe(false);
    expect(d0.warnings.join(" ")).not.toMatch(/öğle/i);
  });

  it("a day without visits gets no meals (they'd only inflate the budget)", () => {
    const plan = generatePlan(places, { ...base, days: 14 }, fares);
    for (const d of plan.days) if (!d.items.some((i) => i.kind !== "meal")) expect(d.items).toHaveLength(0);
  });

  it("a long late-morning visit doesn't swallow lunch", () => {
    const long = places.map((p) => p.id === "m1" ? { ...p, visitMinutes: 180 } : p);
    const d0 = generatePlan(long, { ...base, startTime: "11:00", pace: "relaxed", days: 1, mustSee: ["m1"] }, fares).days[0];
    expect(d0.items.some((i) => i.kind === "meal" && i.start <= "15:30")).toBe(true);
  });

  it("crossing the Bosphorus is never a walk", () => {
    const eu = { lat: 41.0230, lng: 29.0050, zone: "besiktas" as const }, asia = { lat: 41.0220, lng: 29.0120, zone: "kadikoy-uskudar" as const };
    expect(travel(eu, asia, base, fares, false).mode).not.toBe("walk");
    expect(travel(eu, { ...asia, zone: "besiktas" }, base, fares, false).mode).toBe("walk");
  });

  it("a leg longer than what is left of the daily walking cap goes by transit", () => {
    const x = { lat: 41.0, lng: 29.0 }, y = { lat: 41.008, lng: 29.0 }; // about 1.1 km by road, under the 1.5 km leg limit
    expect(travel(x, y, base, fares, 5).mode).toBe("walk");
    expect(travel(x, y, base, fares, 0.5).mode).not.toBe("walk");
    expect(travel(x, y, base, fares, true).mode).not.toBe("walk");
  });

  it("budget summary transport equals the sum of the rounded days", () => {
    const f = { ...fares, istanbulkartFullTRY: 30.7 };
    const plan = generatePlan(places, { ...base, walking: "low", days: 3 }, f);
    const days = plan.days.reduce((s, d) => s + Math.round(d.items.reduce((x, i) => x + (i.travel.costTotal ?? 0), 0)), 0);
    expect(plan.totals.transportTRY).toBe(days);
  });

  it("a must-see whose district falls on its closed day moves to an open day", () => {
    const plan = generatePlan(places, { ...base, startDate: "2026-12-22", days: 2, mustSee: ["m2"] }, fares); // m2 closed on Tuesday
    expect(plan.days.some((d) => d.items.some((i) => i.placeId === "m2"))).toBe(true);
  });
});

it("real İstanbul data: no day walks more than the chosen daily limit (every leg is checked, meals and evenings too)", async () => {
  const fs = await import("node:fs");
  const real: Place[] = JSON.parse(fs.readFileSync("src/data/places.json", "utf8"));
  const realFares: Fares = JSON.parse(fs.readFileSync("src/data/fares.json", "utf8"));
  const cap = { low: 4, medium: 8, high: 14 } as const;
  let days = 0;
  for (const walking of ["low", "medium", "high"] as const) for (const stay of ["tarihi-yarimada", "beyoglu", "kadikoy-uskudar", "besiktas"] as const)
    for (const interests of [["tarih"], ["manzara", "yemek"], ["sanat", "alisveris", "tarih"]] as Answers["interests"][]) {
      const plan = generatePlan(real, { ...base, walking, stay, interests, days: 3, evening: true, transport: "public" }, realFares, "tr", undefined, new Date("2026-12-16T06:00:00Z"));
      for (const d of plan.days) { days++; expect(d.walkedKm, `${walking} ${stay} ${interests} day ${d.index}`).toBeLessThanOrEqual(cap[walking]); expect(d.warnings.join(" ")).not.toMatch(/seçtiğin sınır/); }
    }
  expect(days).toBe(3 * 4 * 3 * 3);
});
