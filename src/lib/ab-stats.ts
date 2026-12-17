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

type TimedEv = { name: string; sid: string; at: string; props?: Record<string, unknown> };
const isBrowser = (sid: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sid); // not server rows like order:… or iyzico
/** [browsers that saw the paywall, of them started checkout] */
export function paywallToCheckout(xs: TimedEv[]): readonly [number, number] {
  const saw = new Set(xs.filter((e) => e.name === "paywall_viewed").map((e) => e.sid));
  return [saw.size, new Set(xs.filter((e) => e.name === "checkout_started" && e.props?.upgrade !== true && saw.has(e.sid)).map((e) => e.sid)).size];
}
/** [browsers, of them seen on 2+ different Istanbul days]: retention from events already collected */
export function cameBack(xs: TimedEv[]): readonly [number, number] {
  const days = new Map<string, Set<string>>();
  for (const e of xs) { if (!isBrowser(e.sid)) continue; const d = new Date(e.at).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }); if (!days.has(e.sid)) days.set(e.sid, new Set()); days.get(e.sid)!.add(d); }
  return [days.size, [...days.values()].filter((s) => s.size > 1).length];
}
