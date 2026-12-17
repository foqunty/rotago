import { reconcileStale } from "@/lib/settle";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash, safeEqual } from "@/lib/session";
import { chargeFor, isPackageId, PACKAGES, REFUND_DAYS, studentPrice } from "@/lib/packages";
import { plannedDays } from "@/lib/view";
import { initCheckout, paymentsEnabled } from "@/lib/iyzico";
import { clientKey, limited } from "@/lib/ratelimit";
import { errText } from "@/lib/log";
import { OrderConflict } from "@/lib/order-conflict";

export async function POST(req: Request) {
  const lang = await getLang();
  const t = pick(lang);
  const blocked = limited(req, "checkout", 30, 10 * 60_000, t("Çok fazla ödeme denemesi. Birkaç dakika sonra tekrar dene.", "Too many payment attempts. Try again in a few minutes."));
  if (blocked) return blocked;
  if (!paymentsEnabled()) return NextResponse.json({ error: t("Ödeme şu an kapalı.", "Payments are currently closed.") }, { status: 503 });
  const body = await req.json().catch(() => null);
  const bodyTripId = typeof body?.tripId === "string" ? body.tripId : "";
  if (!isPackageId(body?.packageId)) return NextResponse.json({ error: t("Paket geçersiz.", "Invalid package.") }, { status: 400 });
  const owner = await getOrCreateOwnerHash(); // renews the cookie; a missing one gets a fresh id that matches no trip (404)
  const trip = await store.getTrip(bodyTripId);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: t("Bulunamadı.", "Not found.") }, { status: 404 });
  const tripId = trip.id; // the stored spelling: an upper-case UUID must not dodge the one-pending-order lock
  // Plans close 90 days after creation; the 14-day refund promise must still be usable after paying.
  if (Date.now() - Date.parse(trip.createdAt) > (90 - REFUND_DAYS) * 86_400_000) return NextResponse.json({ error: t(`Bu plan ${90 - REFUND_DAYS} günden eski ve yakında kapanacak; ödeme yerine yeni bir plan oluştur.`, `This plan is over ${90 - REFUND_DAYS} days old and closes soon; make a new plan instead of paying.`) }, { status: 409 });
  if (trip.packageId === body.packageId || trip.packageId === "tam-takvim") return NextResponse.json({ error: t("Bu paket zaten açık.", "This package is already unlocked.") }, { status: 409 });

  const uncertainMsg = t("Önceki ödemen henüz doğrulanmadı. Kartından çekildiyse plan kendiliğinden açılır; çift ödeme olmaması için 30 dakika yeni ödeme alınmaz.", "Your previous payment isn’t confirmed yet. If your card was charged the plan unlocks by itself; to avoid paying twice, no new payment is taken for 30 minutes.");
  const amountTRY = chargeFor(body.packageId, plannedDays(trip), trip.packageId, studentPrice(trip.answers));
  // The page showed another price (the plan changed in another tab): never charge what the buyer didn't see.
  if (typeof body.expectedTRY === "number" && body.expectedTRY !== amountTRY) return NextResponse.json({ error: t(`Plan değiştiği için fiyat ${amountTRY} TL oldu. Sayfayı yenileyip yeni fiyatı gör.`, `The plan changed, so the price is now ${amountTRY} TL. Reload the page to see it.`) }, { status: 409 });
  let open = await store.openOrder(tripId, body.packageId);
  // Any package: no second charge while one is under review.
  if (open?.status === "review") return NextResponse.json({ error: t("Önceki ödemen iyzico incelemesinde. Sonuçlanmadan yeni ödeme alınmaz.", "Your previous payment is under iyzico review. No new payment until it’s resolved.") }, { status: 409 });
  if (await store.uncertainOrder(tripId)) return NextResponse.json({ error: uncertainMsg }, { status: 409 });
  // The other package's payment page still open (another tab): paying both would charge 220 TL for a 120 TL plan.
  const other = await store.openOrder(tripId, body.packageId === "tam" ? "tam-takvim" : "tam");
  if (other?.status === "pending") return NextResponse.json({ error: t("Diğer paket için açık bir ödeme sayfan var. Önce onu tamamla ya da 30 dakika sonra tekrar dene.", "A payment page for the other package is still open. Finish it first, or try again in 30 minutes.") }, { status: 409 });
  // A link opened at another price (plan or tier changed since) is never reused.
  if (open && open.amountTRY !== amountTRY) { await store.failOrder(open.id); open = null; }
  if (open?.paymentPageUrl) return NextResponse.json({ url: open.paymentPageUrl, orderId: open.id });
  const appUrl = process.env.APP_URL ?? new URL(req.url).origin;
  if (process.env.NODE_ENV === "production" && !appUrl.startsWith("https://")) return NextResponse.json({ error: t("Ödeme yalnız HTTPS adreste açılır.", "Payment only opens on an HTTPS address.") }, { status: 503 });
  const pkg = PACKAGES[body.packageId as keyof typeof PACKAGES];
  const order = {
    id: crypto.randomUUID(), tripId, ownerHash: owner, packageId: body.packageId, amountTRY,
    status: "pending" as const, provider: "iyzico" as const, createdAt: new Date().toISOString(),
  };
  // A page left open past 30 minutes may still have been paid (no webhook, buyer never came back): ask iyzico before closing it.
  for (const o of await store.pendingTokens(tripId)) {
    if (Date.now() - Date.parse(o.createdAt) <= 30 * 60_000) continue;
    const r = await reconcileStale(o.token!, o.id);
    if (r === "unknown") return NextResponse.json({ error: t("Önceki ödeme sayfanın sonucunu iyzico’dan alamadık. Çift ödeme olmaması için birkaç dakika sonra tekrar dene.", "We couldn’t get the result of your previous payment page from iyzico. To avoid paying twice, try again in a few minutes.") }, { status: 409 });
  }
  // The check above may have put an old payment under review: no new charge until it is resolved.
  if ((await store.openOrder(tripId, body.packageId))?.status === "review") return NextResponse.json({ error: t("Önceki ödemen iyzico incelemesinde. Sonuçlanmadan yeni ödeme alınmaz.", "Your previous payment is under iyzico review. No new payment until it’s resolved.") }, { status: 409 });
  await store.expireStalePending(tripId); // an abandoned page from yesterday must not block today's checkout
  try { await store.saveOrder(order); }
  catch (e) {
    // The other page may have just been retired as uncertain: say so, not "finish the open page".
    if (e instanceof OrderConflict && await store.uncertainOrder(tripId)) return NextResponse.json({ error: uncertainMsg }, { status: 409 });
    if (e instanceof OrderConflict) return NextResponse.json({ error: t("Bu plan için açık bir ödeme sayfası var (başka bir sekmede ya da pakette). Önce onu tamamla ya da 30 dakika sonra tekrar dene.", "A payment page for this plan is already open (another tab or package). Finish it first, or try again in 30 minutes.") }, { status: 409 });
    throw e;
  }
  // Two tabs pressing Pay together: only the oldest order opens a payment page, so one person can't be charged twice.
  const first = [...await store.recentPending(tripId, "tam"), ...await store.recentPending(tripId, "tam-takvim")]
    .sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id.localeCompare(y.id))[0]; // any package: two tabs, two packages, one charge
  if (first && first.id !== order.id) {
    await store.failOrder(order.id);
    return NextResponse.json({ error: t("Ödeme başka bir sekmede açılıyor. O sekmeden devam et.", "Payment is opening in another tab. Continue there.") }, { status: 409 });
  }
  // Re-read just before charging: a payment that settled in another tab, or a swap that changed the price, since this request began.
  const fresh = await store.getTrip(tripId);
  const opened = fresh && (fresh.packageId === body.packageId || fresh.packageId === "tam-takvim");
  if (!fresh || opened || chargeFor(body.packageId, plannedDays(fresh), fresh.packageId, studentPrice(fresh.answers)) !== amountTRY) {
    await store.failOrder(order.id);
    return NextResponse.json({ error: opened ? t("Bu paket zaten açık. Sayfayı yenile.", "This package is already unlocked. Reload the page.") : t("Plan bu arada değişti. Sayfayı yenileyip tekrar dene.", "The plan changed in the meantime. Reload the page and try again.") }, { status: 409 });
  }
  try {
    const { paymentPageUrl, token } = await initCheckout({
      orderId: order.id, amountTRY, itemName: `RotaGo ${lang === "en" ? pkg.nameEn : pkg.name}`, lang,
      callbackUrl: `${appUrl}/api/payment/callback`,
      ip: clientKey(req) === "local" ? "" : clientKey(req),
    });
    // Only the payment fields, and only if the order is still this owner's: "Verimi sil" during this call must stay done.
    if (!await store.attachCheckout(order.id, owner, token, paymentPageUrl)) return NextResponse.json({ error: t("Bu plan artık yok.", "This plan no longer exists.") }, { status: 410 });
    return NextResponse.json({ url: paymentPageUrl, orderId: order.id });
  } catch (e) {
    console.error("checkout init", errText(e));
    await store.failOrder(order.id);
    return NextResponse.json({ error: t("Ödeme sayfası açılamadı, tekrar dene.", "Couldn’t open the payment page, try again.") }, { status: 502 });
  }
}
