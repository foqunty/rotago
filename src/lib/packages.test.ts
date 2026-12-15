import { expect, it } from "vitest";
import { sumOnePerPackage } from "./packages";

it("a duplicate charge doesn't buy a bigger plan; Tam plus calendar upgrade adds up", () => {
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam", amountTRY: 100 }])).toBe(100);
  expect(sumOnePerPackage([{ packageId: "tam", amountTRY: 100 }, { packageId: "tam-takvim", amountTRY: 20 }])).toBe(120);
  expect(sumOnePerPackage([])).toBe(0);
});
