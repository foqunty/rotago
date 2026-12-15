import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { isPackageId, PACKAGES } from "@/lib/packages";
import { initCheckout, paymentsEnabled } from "@/lib/iyzico";

export async function POST(req: Request) {
  if (!paymentsEnabled()) return NextResponse.json({ error: "Ödeme şu an kapalı." }, { status: 503 });
  const body = await req.json().catch(() => null);
  const tripId = typeof body?.tripId === "string" ? body.tripId : "";
  if (!isPackageId(body?.packageId)) return NextResponse.json({ error: "Paket geçersiz." }, { status: 400 });
  const owner = await getOwnerHash();
  const trip = store.getTrip(tripId);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: "Bulunamadı." }, { status: 404 });
  if (trip.packageId === body.packageId || trip.packageId === "tam-takvim") return NextResponse.json({ error: "Bu paket zaten açık." }, { status: 409 });

  const open = store.openOrder(tripId, body.packageId);
  // Any package: no second charge while one is under review.
  if (open?.status === "review") return NextResponse.json({ error: "Önceki ödemen iyzico incelemesinde. Sonuçlanmadan yeni ödeme alınmaz." }, { status: 409 });
  if (open?.paymentPageUrl) return NextResponse.json({ url: open.paymentPageUrl, orderId: open.id });
  const appUrl = process.env.APP_URL ?? new URL(req.url).origin;
  if (process.env.NODE_ENV === "production" && !appUrl.startsWith("https://")) return NextResponse.json({ error: "Ödeme yalnız HTTPS adreste açılır." }, { status: 503 });
  const pkg = PACKAGES[body.packageId as keyof typeof PACKAGES];
  const order = {
    id: crypto.randomUUID(), tripId, ownerHash: owner, packageId: body.packageId, amountTRY: pkg.priceTRY,
    status: "pending" as const, provider: "iyzico" as const, createdAt: new Date().toISOString(),
  };
  store.saveOrder(order);
  try {
    const { paymentPageUrl, token } = await initCheckout({
      orderId: order.id, amountTRY: pkg.priceTRY, itemName: `RotaGo ${pkg.name}`,
      callbackUrl: `${appUrl}/api/payment/callback`,
      ip: (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim(),
    });
    store.saveOrder({ ...order, token, paymentPageUrl });
    return NextResponse.json({ url: paymentPageUrl, orderId: order.id });
  } catch (e) {
    console.error("checkout init", e);
    store.failOrder(order.id);
    return NextResponse.json({ error: "Ödeme sayfası açılamadı, tekrar dene." }, { status: 502 });
  }
}
