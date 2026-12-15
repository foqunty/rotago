import "server-only";
import { store } from "./store";
import { retrievePayment } from "./iyzico";

/** Single place where an order becomes paid: verified with iyzico, amount and currency checked, idempotent. */
export async function settle(token: string): Promise<{ ok: boolean; tripId?: string; reason?: string; attempted?: boolean }> {
  // The order is found by the token we stored at checkout, never by ids from an unverified body.
  const order = store.getOrderByToken(token);
  if (!order) return { ok: false, reason: "sipariş bulunamadı" };
  const v = await retrievePayment(token, order.id);
  if (!v.ok) {
    if (v.reason !== "signature mismatch") store.failOrder(order.id);
    return { ok: false, tripId: order.tripId, reason: v.reason, attempted: !!v.paymentId };
  }
  if (v.currency !== "TRY" || Math.round(v.paidPrice * 100) !== Math.round(order.amountTRY * 100)) {
    store.failOrder(order.id);
    return { ok: false, tripId: order.tripId, reason: "tutar uyuşmuyor" };
  }
  const granted = store.grant(order.id, v.paymentId, `payment:${v.paymentId}`);
  if (granted) store.addEvent({ name: "payment_completed", sid: `order:${order.id}`, at: new Date().toISOString(), props: { packageId: order.packageId } });
  return { ok: granted, tripId: order.tripId, reason: granted ? undefined : "plan bulunamadı" };
}
