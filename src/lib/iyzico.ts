import "server-only";
import crypto from "node:crypto";
// @ts-expect-error iyzipay ships no types
import Iyzipay from "iyzipay";
// iyzipay loads lib/resources/* with a dynamic require the build tracer misses; this static import lets it follow
// IyzipayResource -> postman-request and its dependencies (next.config ships lib/resources itself).
import "iyzipay/lib/IyzipayResource";
import { safeEqual } from "./session";

export const isSandbox = () => (process.env.IYZICO_BASE_URL ?? "https://sandbox-api.iyzipay.com").includes("sandbox");
export const paymentsEnabled = () => !!(process.env.IYZICO_API_KEY && process.env.IYZICO_SECRET_KEY);

function client() {
  return new Iyzipay({
    apiKey: process.env.IYZICO_API_KEY,
    secretKey: process.env.IYZICO_SECRET_KEY,
    uri: process.env.IYZICO_BASE_URL ?? "https://sandbox-api.iyzipay.com",
  });
}

const call = <T>(fn: (cb: (err: unknown, res: T) => void) => void) =>
  new Promise<T>((resolve, reject) => fn((err, res) => (err ? reject(err) : resolve(res))));

const sign = (parts: string[]) =>
  crypto.createHmac("sha256", process.env.IYZICO_SECRET_KEY!).update(parts.join(":")).digest("hex");

export async function initCheckout(o: { orderId: string; amountTRY: number; itemName: string; callbackUrl: string; ip: string; lang?: "tr" | "en" }) {
  const price = o.amountTRY.toFixed(2);
  // Buyer/address fields are mandatory for iyzico. We send fixed sandbox placeholders
  // instead of collecting identity numbers or addresses from users (data minimisation).
  const req = {
    locale: o.lang === "en" ? Iyzipay.LOCALE.EN : Iyzipay.LOCALE.TR,
    conversationId: o.orderId,
    price,
    paidPrice: price,
    currency: Iyzipay.CURRENCY.TRY,
    basketId: o.orderId,
    paymentGroup: Iyzipay.PAYMENT_GROUP.PRODUCT,
    callbackUrl: o.callbackUrl,
    enabledInstallments: [1],
    buyer: {
      id: "guest", name: "RotaGo", surname: "Misafir", gsmNumber: "+905350000000", email: "email@email.com" /* iyzico sample placeholder; .test TLD is rejected */,
      identityNumber: "11111111111", registrationAddress: "İstanbul", ip: o.ip || "85.34.78.112",
      city: "Istanbul", country: "Turkey", zipCode: "34000",
    },
    billingAddress: { contactName: "RotaGo Misafir", city: "Istanbul", country: "Turkey", address: "İstanbul", zipCode: "34000" },
    basketItems: [{ id: o.orderId, name: o.itemName, category1: "Dijital plan", itemType: Iyzipay.BASKET_ITEM_TYPE.VIRTUAL, price }],
  };
  const res = await call<Record<string, string>>((cb) => client().checkoutFormInitialize.create(req, cb));
  if (res.status !== "success") throw new Error(`iyzico init failed: ${res.errorCode} ${res.errorMessage}`);
  if (!res.signature || !safeEqual(res.signature, sign([res.conversationId, res.token]))) throw new Error("iyzico init signature mismatch");
  return { token: res.token as string, paymentPageUrl: res.paymentPageUrl as string };
}

export interface VerifiedPayment { ok: boolean; orderId: string; paymentId: string; paidPrice: number; price: number; currency: string; reason?: string; review?: boolean; terminal?: boolean }

/** iyzico signs prices without trailing decimal zeros ("100.00" -> "100", "10.50" -> "10.5"). */
export const priceForSig = (v: unknown) => { if (v == null) return v; const s = String(v); return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s; };

/** Asks iyzico for the payment result. The callback/webhook body is never trusted on its own. */
export async function retrievePayment(token: string, orderId: string): Promise<VerifiedPayment> {
  const res = await call<Record<string, string>>((cb) =>
    client().checkoutForm.retrieve({ locale: Iyzipay.LOCALE.TR, conversationId: orderId, token }, cb));
  const base = { orderId: String(res.basketId ?? ""), paymentId: String(res.paymentId ?? ""), paidPrice: Number(res.paidPrice), price: Number(res.price), currency: String(res.currency ?? "") };
  // API/transport error: not terminal, a later callback or webhook may still succeed.
  if (res.status !== "success") return { ok: false, ...base, reason: `${res.errorCode ?? ""} ${res.errorMessage ?? ""}`.trim() };
  // Missing fields join as "" (like iyzipay's own join), not "undefined".
  const expected = sign([res.paymentStatus, res.paymentId, res.currency, res.basketId, res.conversationId, priceForSig(res.paidPrice), priceForSig(res.price), res.token].map((v) => (v == null ? "" : String(v))));
  if (!res.signature || !safeEqual(res.signature, expected)) return { ok: false, ...base, reason: "signature mismatch" };
  if (res.paymentStatus !== "SUCCESS") return { ok: false, ...base, reason: res.paymentStatus, terminal: res.paymentStatus === "FAILURE" };
  if (res.basketId !== orderId || res.conversationId !== orderId || res.token !== token) return { ok: false, ...base, reason: "order mismatch" };
  // fraudStatus 0 = iyzico is still reviewing: not a failure, but no access until it turns 1 (docs.iyzico.com fraud notifications).
  if (Number(res.fraudStatus) === 0) return { ok: false, ...base, reason: "fraud review", review: true };
  if (Number(res.fraudStatus) !== 1) return { ok: false, ...base, reason: `fraudStatus ${res.fraudStatus}`, terminal: Number(res.fraudStatus) === -1 };
  if (!base.paymentId || !Number.isFinite(base.paidPrice) || !Number.isFinite(base.price)) return { ok: false, ...base, reason: "eksik ödeme bilgisi" };
  return { ok: true, ...base };
}

/** X-IYZ-SIGNATURE-V3 for hosted-page (Checkout Form) notifications, per docs.iyzico.com/en/advanced/webhook */
export function verifyHppWebhook(body: Record<string, unknown>, header: string | null) {
  if (!header) return false;
  const secretKey = process.env.IYZICO_SECRET_KEY!;
  const key = secretKey + String(body.iyziEventType ?? "") + String(body.iyziPaymentId ?? "") + String(body.token ?? "")
    + String(body.paymentConversationId ?? "") + String(body.status ?? "");
  const expected = crypto.createHmac("sha256", secretKey).update(key).digest("hex");
  return safeEqual(expected, header.toLowerCase());
}
