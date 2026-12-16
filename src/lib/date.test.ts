import { describe, expect, it } from "vitest";
import { maskDate, parseDate } from "./date";

describe("date field", () => {
  it("adds slashes while typing", () => {
    expect(maskDate("2")).toBe("2");
    expect(maskDate("251")).toBe("25/1");
    expect(maskDate("25122026")).toBe("25/12/2026");
    expect(maskDate("25.12.2026x99")).toBe("25/12/2026");
  });
  it("reads day/month/year, rejects impossible dates", () => {
    expect(parseDate("19/12/2026")).toBe("2026-12-19");
    expect(parseDate("29/02/2028")).toBe("2028-02-29");
    expect(parseDate("31/02/2027")).toBeNull();
    expect(parseDate("12/2026")).toBeNull();
  });
});

import { parseDuration } from "./date";
describe("trip length", () => {
  it("understands numbers, days and weeks in Turkish and English", () => {
    expect(parseDuration("14")).toBe(14);
    expect(parseDuration("14 gün")).toBe(14);
    expect(parseDuration("2 hafta")).toBe(14);
    expect(parseDuration("İki Hafta")).toBe(14);
    expect(parseDuration("bir hafta 3 gün")).toBe(10);
    expect(parseDuration("10 days")).toBe(10);
    expect(parseDuration("2 weeks")).toBe(14);
    expect(parseDuration("hafta")).toBe(7);
    expect(parseDuration("çok")).toBeNull();
    expect(parseDuration("on iki gün")).toBe(12);
    expect(parseDuration("on dört gün")).toBe(14);
    expect(parseDuration("1.5 days")).toBeNull();
    expect(parseDuration("a week")).toBe(7);
  });
});

import { AnswersSchema } from "./types";
describe("AnswersSchema startDate", () => {
  it("rejects a month 13 instead of throwing", () => {
    expect(() => AnswersSchema.shape.startDate.safeParse("2026-13-01")).not.toThrow();
    expect(AnswersSchema.shape.startDate.safeParse("2026-13-01").success).toBe(false);
    expect(AnswersSchema.shape.startDate.safeParse("2026-02-30").success).toBe(false);
    expect(AnswersSchema.shape.startDate.safeParse("2026-12-17").success).toBe(true);
  });
});

describe("parseDuration edge cases", () => {
  it("reads English numbers past five and rejects ranges", async () => {
    const { parseDuration } = await import("./date");
    expect(parseDuration("1 week and six days")).toBe(13);
    expect(parseDuration("ten days")).toBe(10);
    expect(parseDuration("3-4 days")).toBeNull();
    expect(parseDuration("3–4 gün")).toBeNull();
  });
});
