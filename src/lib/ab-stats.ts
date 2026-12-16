type Ev = { name: string; sid: string; props?: Record<string, unknown> };

/** T10 row for one version, per browser that SAW it. The success page doesn't know what was shown (its "ab" is the browser's
 * group), so a payment counts by who saw; an upgrade (plan already open) isn't a checkout; "none" (one locked day) is outside the test.
 * shortcut: a browser that saw A on one plan and B on another counts in both rows; per-trip attribution if the sample grows. */
export function abRow(ev: Ev[], v: "A" | "B") {
  const saw = new Set(ev.filter((e) => e.name === "paywall_viewed" && e.props?.ab === v).map((e) => e.sid));
  const users = (f: (e: Ev) => boolean) => new Set(ev.filter((e) => saw.has(e.sid) && f(e)).map((e) => e.sid)).size;
  return {
    seen: saw.size,
    went: users((e) => e.name === "checkout_started" && e.props?.ab === v && e.props?.upgrade !== true),
    paid: users((e) => e.name === "payment_success_viewed"),
  };
}
