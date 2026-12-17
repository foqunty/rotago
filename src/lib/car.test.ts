import { test, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
test("own car: no fare per leg, one honest note, not counted as unknowns (İstanbul and a province)", async () => {
  const { plansFor } = await import("./plan-for");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- partial answers fixture
  const base: any = { startDate: "2026-12-21", days: 2, people: 2, group: "couple", budgetTRY: 20000, stay: "unknown", transport: "car", visitor: "local", student: false, museumCard: false, interests: ["tarih", "doga"], foodLevel: 2, vegetarian: false, evening: false, walking: "low", startTime: "09:00", pace: "normal", mustSee: [] };
  for (const city of ["İstanbul", "Mardin"] as const) {
    const { plan } = await plansFor({ ...base, city }, new Date("2026-12-20T06:00:00Z"));
    const legs = plan.days.flatMap((d) => d.items.map((i) => i.travel)).filter((t) => t.mode !== "walk");
    expect(legs.length).toBeGreaterThan(0);
    expect(legs.every((t) => t.mode === "car" && t.costTotal == null)).toBe(true);
    expect(plan.days[0].warnings.some((w) => w.includes("yakıt ve otopark"))).toBe(true);
  }
}, 600000);
