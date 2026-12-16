import { NextResponse } from "next/server";
import { getLang } from "@/lib/lang-server";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { limited } from "@/lib/ratelimit";
import { REFUND_DAYS } from "@/lib/packages";

/** Records a refund request for one paid order of the caller's own plan. Only the server writes this event (it isn't in
 * the /api/events allow-list), so a request on /stats can't be forged from message text; the refund itself is done by
 * hand in the iyzico panel and goes back to the paying card, so no contact details are asked for. */
export async function POST(req: Request, ctx: RouteContext<"/api/trips/[id]/refund">) {
  const en = (await getLang()) === "en";
  const blocked = limited(req, "refund", 10, 10 * 60_000, en ? "Too many requests. Try again in a few minutes." : "Çok fazla istek. Birkaç dakika sonra tekrar dene.");
  if (blocked) return blocked;
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: en ? "Not found." : "Bulunamadı." }, { status: 404 });
  const b = await req.json().catch(() => null);
  const order = (await store.paidOrders(trip.id)).find((o) => o.id === b?.orderId && safeEqual(o.ownerHash, owner));
  if (!order?.paidAt) return NextResponse.json({ error: en ? "No payment found for this plan." : "Bu plan için ödeme bulunamadı." }, { status: 404 });
  if (Date.now() - Date.parse(order.paidAt) >= REFUND_DAYS * 86_400_000) return NextResponse.json({ error: en ? `The ${REFUND_DAYS}-day refund window has passed.` : `${REFUND_DAYS} günlük iade süresi geçti.` }, { status: 410 });
  const sid = `order:${order.id}`;
  // shortcut: duplicate check scans events (a double click can still race in); a refunded flag on the order needs a migration.
  if (!(await store.events()).some((e) => e.name === "refund_requested" && e.sid === sid)) {
    await store.addEvent({ name: "refund_requested", sid, at: new Date().toISOString(), props: { packageId: order.packageId, amountTRY: order.amountTRY, paymentId: order.paymentId ?? "", paidAt: order.paidAt } });
  }
  return NextResponse.json({ ok: true });
}
