import { describe, expect, it } from "vitest";
import { chargeFor, packagePrice } from "./packages";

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
