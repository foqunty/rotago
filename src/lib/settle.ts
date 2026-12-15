import "server-only";
import { store } from "./store";
import { retrievePayment } from "./iyzico";

/** Single place where an order becomes paid: verified with iyzico, amount and currency checked, idempotent. */
export async function settle(token: string): Promise<{ ok: boolean; tripId?: string; reason?: string; attempted?: boolean; review?: boolean }> {
  // The order is found by the token we stored at checkout, never by ids from an unverified body.
  const order = await store.getOrderByToken(token);
  if (!order) return { ok: false, reason: "sipariş bulunamadı" };
  const v = await retrievePayment(token, order.id);
  if (!v.ok) {
    // Only terminal answers (FAILURE, fraud rejected) close the order; transient ones leave it open for a later verified success.
    if (v.review) await store.markReview(order.id);
    else if (v.terminal) await store.failOrder(order.id);
    else await store.retireCheckout(order.id);
    return { ok: false, tripId: order.tripId, reason: v.reason, attempted: !!v.paymentId, review: v.review };
  }
  if (v.currency !== "TRY" || Math.round(v.paidPrice * 100) !== Math.round(order.amountTRY * 100) || Math.round(v.price * 100) !== Math.round(order.amountTRY * 100)) {
    await store.failOrder(order.id);
    return { ok: false, tripId: order.tripId, reason: "tutar uyuşmuyor" };
  }
  const g = await store.grant(order.id, v.paymentId, `payment:${v.paymentId}`);
  const granted = g !== false;
  if (g === "new") await store.addEvent({ name: "payment_completed", sid: `order:${order.id}`, at: new Date().toISOString(), props: { packageId: order.packageId } });
  return { ok: granted, tripId: order.tripId, reason: granted ? undefined : "plan bulunamadı" };
}
