import { expect, it } from "vitest";
import { abRow } from "./ab-stats";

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
