import { describe, expect, it } from "vitest";
import { abRow, cameBack, paywallToCheckout } from "./ab-stats";

it("T10 counts by the version a browser saw, not the success page's default", () => {
  const ev = [
    { name: "paywall_viewed", sid: "a", props: { ab: "A" } },
    { name: "checkout_started", sid: "a", props: { ab: "A" } },
    { name: "payment_success_viewed", sid: "a", props: { ab: "B" } }, // success page tags the browser group
    { name: "paywall_viewed", sid: "b", props: { ab: "B" } },
    { name: "checkout_started", sid: "b", props: { ab: "B", upgrade: true } }, // calendar upgrade: not a checkout
    { name: "paywall_viewed", sid: "c", props: { ab: "none" } }, // one locked day: outside the test
    { name: "payment_success_viewed", sid: "c", props: { ab: "A" } },
  ];
  expect(abRow(ev, "A")).toEqual({ seen: 1, went: 1, paid: 1 });
  expect(abRow(ev, "B")).toEqual({ seen: 1, went: 0, paid: 0 });
});

describe("before/after helpers", () => {
  const e = (name: string, sid: string, at: string) => ({ name, sid, at });
  it("counts paywall viewers who went on to checkout", () => {
    expect(paywallToCheckout([e("paywall_viewed", "a", "2026-12-17T10:00:00Z"), e("paywall_viewed", "b", "2026-12-17T10:00:00Z"), e("checkout_started", "a", "2026-12-17T10:01:00Z"), e("checkout_started", "c", "2026-12-17T10:01:00Z")])).toEqual([2, 1]);
  });
  it("counts a browser as back only on a second İstanbul day", () => {
    // 22:30Z and 23:30Z on the 17th are both the 18th in İstanbul (UTC+3): same day, not back
    expect(cameBack([e("x", "a", "2026-12-17T22:30:00Z"), e("x", "a", "2026-12-17T23:30:00Z"), e("x", "b", "2026-12-17T10:00:00Z"), e("x", "b", "2026-12-18T10:00:00Z")])).toEqual([2, 1]);
  });
});
