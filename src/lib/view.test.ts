import { describe, expect, it } from "vitest";
import { teaser, tripView } from "./view";
import type { Trip } from "./store";

const day = (index: number, stops: number) => ({ index, date: `2026-12-${17 + index}`, zone: "beyoglu", items: Array.from({ length: stops }, () => ({ kind: "visit" })), warnings: [] });
const mealOnly = (index: number) => ({ ...day(index, 0), items: [{ kind: "meal" }] });
const trip = (packageId: Trip["packageId"]) => ({
  id: "t", ownerHash: "o", answers: {}, createdAt: "2026-12-16T00:00:00Z", packageId,
  plan: { days: [day(0, 4), day(1, 3), day(2, 0), day(3, 2), mealOnly(4)], base: {}, totals: {}, adjustments: [], museumCardNote: null },
}) as unknown as Trip;

describe("tripView", () => {
  it("never sells days the catalogue couldn't fill, meal-only days included", () => {
    const v = tripView(trip(null));
    expect(v.days).toHaveLength(1);
    expect(v.lockedDays.map((d) => d.index)).toEqual([1, 3]);
    expect(v.emptyDays).toEqual([2, 4]);
    expect(v.totals).toBeNull();
  });
  it("paid trips get every day and no locked list", () => {
    const v = tripView(trip("tam"));
    expect(v.days).toHaveLength(5);
    expect(v.lockedDays).toEqual([]);
  });
});

describe("price by planned days", () => {
  it("counts only days with stops: 3 planned days stay at the 5-day price", () => {
    const v = tripView(trip(null));
    expect(v.plannedDays).toBe(3);
    expect(v.prices).toEqual({ tam: 100, "tam-takvim": 160 });
  });
});

describe("locked-day teaser", () => {
  const it2 = (name: string, category: string, kind: "visit" | "meal" = "visit") => ({ name, category, kind }) as unknown as import("./types").PlanItem;
  it("shows two different kinds, mosques last", () => {
    expect(teaser([it2("Cami A", "worship"), it2("Cami B", "worship"), it2("Lokanta", "restaurant", "meal"), it2("Kale", "historic"), it2("Müze", "museum")])).toEqual(["Kale", "Müze"]);
    expect(teaser([it2("Cami A", "worship"), it2("Cami B", "worship")])).toEqual(["Cami A", "Cami B"]);
  });
});
