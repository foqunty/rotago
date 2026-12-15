import { describe, expect, it } from "vitest";
import { chargeFor, packagePrice } from "./packages";
import { sumOnePerPackage } from "./packages";

describe("packagePrice", () => {
  it("steps up at 6 and 11 planned days", () => {
    expect([1, 5, 6, 10, 11, 14].map((d) => packagePrice("tam", d))).toEqual([100, 100, 140, 140, 180, 180]);
    expect([5, 6, 14].map((d) => packagePrice("tam-takvim", d))).toEqual([120, 160, 200]);
  });
  it("upgrade to the calendar package charges only the difference", () => {
    expect(chargeFor("tam-takvim", 8, "tam")).toBe(20);
    expect(chargeFor("tam-takvim", 8, null)).toBe(160);
  });
});

it("a duplicate charge doesn't buy a bigger plan; Tam plus calendar upgrade adds up", () => {
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam", amountTRY: 100 }])).toBe(100);
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam-takvim", amountTRY: 20 }])).toBe(120);
  expect(sumOnePerPackage([])).toBe(0);
  expect(sumOnePerPackage([{ packageId: "tam-takvim", amountTRY: 120 }, { packageId: "tam", amountTRY: 100 }])).toBe(120); // two tabs, both full price
  expect(sumOnePerPackage([{ packageId: "tam-takvim", amountTRY: 120 }, { packageId: "tam", amountTRY: 140 }])).toBe(140); // across tiers: not 260
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 140 }, { packageId: "tam-takvim", amountTRY: 20 }, { packageId: "tam-takvim", amountTRY: 120 }])).toBe(160); // late full-price success keeps the upgrade
});
