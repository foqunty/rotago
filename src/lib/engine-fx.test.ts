import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { generatePlan } from "./engine";
import { getFares, getPlaces } from "./data";
import type { Answers } from "./types";

const a: Answers = { startDate: "2027-05-04", days: 1, people: 2, group: "couple", budgetTRY: 50000, stay: "tarihi-yarimada", transport: "public", visitor: "foreign", student: false, museumCard: false, interests: ["tarih"], foodLevel: 2, vegetarian: false, evening: false, walking: "medium", startTime: "09:00", pace: "normal", mustSee: ["ayasofya"] };

it("İstanbul: a euro-only ticket becomes a TL estimate at the TCMB rate; without a rate it stays unknown", () => {
  const with_ = generatePlan(getPlaces(), a, getFares(), "tr", undefined, new Date("2027-05-01T08:00:00Z"), { rate: 50, date: "03.05.2027" });
  const it1 = with_.days.flatMap((d) => d.items).find((i) => i.placeId === "ayasofya")!;
  expect(it1.cost).toMatchObject({ perPerson: 1250, total: 2500, status: "tahmin" }); // 25 € × 50
  expect(it1.cost.note).toContain("TCMB 03.05.2027");
  expect(with_.days[0].warnings.join(" ")).not.toContain("yalnızca euro");
  const without = generatePlan(getPlaces(), a, getFares(), "tr", undefined, new Date("2027-05-01T08:00:00Z"));
  expect(without.days.flatMap((d) => d.items).find((i) => i.placeId === "ayasofya")!.cost.status).toBe("bilinmiyor");
  expect(without.days[0].warnings.join(" ")).toContain("yalnızca euro");
});
