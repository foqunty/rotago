import "server-only";
import { store } from "./store";
import { retrievePayment } from "./iyzico";
import { chargeFor, REFUND_DAYS, studentPrice } from "./packages";
import { plannedDays } from "./view";

/** Purchases still inside the 14-day refund window (each order on its own: an upgrade doesn't restart the first one). */
export const refundable = async (tripId: string) => {
  const [orders, asked] = await Promise.all([store.paidOrders(tripId), store.refundRequests().catch(() => [])]); // an analytics read failing must not hide the plan
  const sids = new Set(asked.map((e) => e.sid)); // already asked: the page says so after a reload instead of offering the button again
  return orders.filter((o) => o.paidAt && Date.now() - Date.parse(o.paidAt) < REFUND_DAYS * 86_400_000)
    .map((o) => ({ id: o.id, packageId: o.packageId, amountTRY: o.amountTRY, paidAt: o.paidAt!, requested: sids.has(`order:${o.id}`) }));
};

// A plan that got smaller while paying is fine for a first purchase; any other price change (bigger plan, or an
// upgrade whose price dropped because Tam was bought in another tab) waits for review.
const mismatch = (now: number, paid: number, current: string | null) => now > paid || (now < paid && current !== null);

/** For a checkout page that is still open: read-only ask; only a verified success goes on to settle(). Anything else
 * leaves the order and its link alone (settle() would retire a link the buyer may still be paying on). */
export async function settleIfPaid(token: string, orderId: string) {
  const v = await retrievePayment(token, orderId).catch(() => null);
  return v?.ok ? settle(token) : null;
}

/** For a page older than 30 minutes, before it is closed: "unknown" (no answer in time) must keep it open, a review must be recorded. */
export async function reconcileStale(token: string, orderId: string): Promise<"paid" | "review" | "unpaid" | "unknown"> {
  const v = await Promise.race([retrievePayment(token, orderId), new Promise<null>((r) => setTimeout(() => r(null), 6000))]).catch(() => null);
  if (!v) return "unknown";
  if (v.ok) { const r = await settle(token).catch(() => null); return r?.ok ? "paid" : r?.review ? "review" : "unknown"; } // settle's own check decides
  if (v.review) { await store.markReview(orderId, v.paymentId || undefined); return "review"; }
  // Closed only when iyzico says FAILURE, or no payment was ever made on the page; a bad signature or half answer may hide a charge.
  return v.terminal || (!v.paymentId && v.reason !== "signature mismatch") ? "unpaid" : "unknown";
}

/** Single place where an order becomes paid: verified with iyzico, amount and currency checked, idempotent. */
export async function settle(token: string): Promise<{ ok: boolean; tripId?: string; reason?: string; attempted?: boolean; review?: boolean; pending?: boolean; duplicate?: boolean }> {
  // The order is found by the token we stored at checkout, never by ids from an unverified body.
  const order = await store.getOrderByToken(token);
  if (!order) return { ok: false, reason: "sipariş bulunamadı" };
  let v: Awaited<ReturnType<typeof retrievePayment>>;
  try { v = await retrievePayment(token, order.id); }
  catch (e) { await store.retireCheckout(order.id); throw e; } // network/SDK error: the card may be charged, so the link is retired (uncertain)
  if (!v.ok) {
    // Only terminal answers (FAILURE, fraud rejected) close the order; transient ones leave it open for a later verified success.
    if (v.review) await store.markReview(order.id);
    else if (v.terminal) await store.failOrder(order.id);
    else await store.retireCheckout(order.id);
    // Transient (not terminal, no review): we can’t tell yet whether the card was charged, so never say "no charge".
    return { ok: false, tripId: order.tripId, reason: v.reason, attempted: !!v.paymentId || (!v.terminal && !v.review), review: v.review, pending: !v.terminal && !v.review };
  }
  if (v.currency !== "TRY" || Math.round(v.paidPrice * 100) !== Math.round(order.amountTRY * 100) || Math.round(v.price * 100) !== Math.round(order.amountTRY * 100)) {
    // iyzico says SUCCESS, so money may have moved: hold for review (no retry button), never a plain failure.
    await store.markReview(order.id, v.paymentId);
    return { ok: false, tripId: order.tripId, reason: "tutar uyuşmuyor", attempted: true, review: true };
  }
  // The plan may have changed since the link was opened (swap/undo): never unlock more days than were paid for.
  const trip = await store.getTrip(order.tripId);
  const alreadyGranted = !!trip && (trip.packageId === order.packageId || trip.packageId === "tam-takvim");
  // Already open through ANOTHER order (callback and webhook of this one race too, so re-read it): a second charge waits for a refund review.
  if (alreadyGranted && order.status !== "paid" && (await store.getOrder(order.id))?.status !== "paid") {
    await store.markReview(order.id, v.paymentId);
    return { ok: false, tripId: order.tripId, reason: "paket zaten açık, ikinci ödeme", attempted: true, review: true, duplicate: true };
  }
  if (order.status !== "paid" && trip && !alreadyGranted && mismatch(chargeFor(order.packageId, plannedDays(trip), trip.packageId, studentPrice(trip.answers)), order.amountTRY, trip.packageId)) {
    await store.markReview(order.id, v.paymentId);
    return { ok: false, tripId: order.tripId, reason: "plan değişti, fiyat uyuşmuyor", attempted: true, review: true };
  }
  // The plan was deleted while paying: held for a refund review, not recorded as an ordinary sale nobody can see.
  if (!trip && order.status !== "paid") { await store.markReview(order.id, v.paymentId); return { ok: false, tripId: order.tripId, reason: "plan silinmiş, ödeme iade incelemesinde", attempted: true, review: true }; }
  const g = await store.grant(order.id, v.paymentId, `payment:${v.paymentId}`);
  if (g === "duplicate") return { ok: false, tripId: order.tripId, reason: "paket zaten açık, ikinci ödeme", attempted: true, review: true, duplicate: true };
  // The plan was deleted while paying: the charge is recorded for accounting and held for a refund, never "try again".
  if (!trip) return { ok: false, tripId: order.tripId, reason: "plan silinmiş, ödeme iade incelemesinde", attempted: true, review: true };
  // Deleted between the read above and the grant: the order is paid (kept for accounting), so it's a refund case, not "plan not found".
  if (g === false && !(await store.getTrip(order.tripId))) return { ok: false, tripId: order.tripId, reason: "plan silinmiş, ödeme iade incelemesinde", attempted: true, review: true };
  const granted = g !== false;
  // One buyer per first purchase: an upgrade (Tam already open) is not a second buyer. No trip id in analytics (deletion promise).
  if (g === "new" && trip?.packageId == null) await store.addEvent({ name: "payment_completed", sid: `order:${order.id}`, at: new Date().toISOString(), props: { packageId: order.packageId } }).catch(() => {}); // the plan is already open: a log failure must not show "payment pending"
  return { ok: granted, tripId: order.tripId, reason: granted ? undefined : "plan bulunamadı" };
}
