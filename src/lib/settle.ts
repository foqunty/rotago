import "server-only";
import { store } from "./store";
import { retrievePayment } from "./iyzico";

/** Single place where an order becomes paid: verified with iyzico, amount and currency checked, idempotent. */
export async function settle(token: string): Promise<{ ok: boolean; tripId?: string; reason?: string; attempted?: boolean }> {
  const v = await retrievePayment(token);
  const order = v.orderId ? store.getOrder(v.orderId) : null;
  if (!order) return { ok: false, reason: "sipariş bulunamadı" };
  if (!v.ok) {
    store.failOrder(order.id);
    return { ok: false, tripId: order.tripId, reason: v.reason, attempted: !!v.paymentId };
  }
  if (v.currency !== "TRY" || Math.abs(v.paidPrice - order.amountTRY) > 0.001) {
    store.failOrder(order.id);
    return { ok: false, tripId: order.tripId, reason: "tutar uyuşmuyor" };
  }
  store.grant(order.id, v.paymentId, `payment:${v.paymentId}`);
  return { ok: true, tripId: order.tripId };
}
