import { describe, expect, it } from "vitest";
import { chargeFor, packagePrice } from "./packages";
import { sumOnePerPackage } from "./packages";

describe("packagePrice", () => {
  it("steps up at 6 and 11 planned days", () => {
    expect([1, 2, 3, 5, 6, 10, 11, 14].map((d) => packagePrice("tam", d))).toEqual([80, 80, 100, 100, 140, 140, 180, 180]);
    expect([2, 3, 5, 6, 14].map((d) => packagePrice("tam-takvim", d))).toEqual([140, 160, 160, 200, 240]);
  });
  it("upgrade to the calendar package charges only the difference", () => {
    expect(chargeFor("tam-takvim", 8, "tam")).toBe(60);
    expect(chargeFor("tam-takvim", 8, null)).toBe(200);
  });
});

it("a duplicate charge doesn't buy a bigger plan; Tam plus calendar upgrade adds up", () => {
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam", amountTRY: 100 }])).toBe(100);
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam-takvim", amountTRY: 60 }])).toBe(160);
  expect(sumOnePerPackage([])).toBe(0);
  expect(sumOnePerPackage([{ packageId: "tam-takvim", amountTRY: 160 }, { packageId: "tam", amountTRY: 100 }])).toBe(160); // two tabs, both full price
  expect(sumOnePerPackage([{ packageId: "tam-takvim", amountTRY: 160 }, { packageId: "tam", amountTRY: 140 }])).toBe(160); // across tiers: not 300
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 140 }, { packageId: "tam-takvim", amountTRY: 60 }, { packageId: "tam-takvim", amountTRY: 160 }])).toBe(200); // late full-price success keeps the upgrade
});

describe("weekend tier (17.12): 2 days", () => {
  it("Tam 80, Grup 140, student 40 / 100, upgrade stays 60", () => {
    expect(packagePrice("tam", 2)).toBe(80);
    expect(packagePrice("tam-takvim", 2)).toBe(140);
    expect(packagePrice("tam", 2, true)).toBe(40);
    expect(packagePrice("tam-takvim", 2, true)).toBe(100);
    expect(chargeFor("tam-takvim", 2, "tam")).toBe(60);
  });
});

describe("student price (17.12)", () => {
  it("Tam 60, Grup 120, tiers and the +60 upgrade unchanged", () => {
    expect(packagePrice("tam", 3, true)).toBe(60);
    expect(packagePrice("tam", 8, true)).toBe(100);
    expect(packagePrice("tam-takvim", 3, true)).toBe(120);
    expect(chargeFor("tam-takvim", 12, "tam", true)).toBe(60);
    expect(chargeFor("tam", 3, null, false)).toBe(100);
    expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 60 }, { packageId: "tam-takvim", amountTRY: 60 }])).toBe(120);
  });
});

describe("studentPrice needs a verified school email", () => {
  it("box alone is not enough", async () => {
    const { studentPrice } = await import("./packages");
    expect(studentPrice({ student: true })).toBe(false);
    expect(studentPrice({ student: true, studentEdu: true })).toBe(true);
    expect(studentPrice({ student: false, studentEdu: true })).toBe(false);
  });
});
