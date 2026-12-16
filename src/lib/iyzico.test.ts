import { describe, expect, it, vi, beforeAll } from "vitest";
import crypto from "node:crypto";
vi.mock("server-only", () => ({}));

const SECRET = "test-secret-not-real";
let verify: (b: Record<string, unknown>, h: string | null) => boolean;
beforeAll(async () => { process.env.IYZICO_SECRET_KEY = SECRET; ({ verifyHppWebhook: verify } = await import("./iyzico")); });

// HPP payload shape from docs.iyzico.com/ek-servisler/webhook
const body = { paymentConversationId: "123456789", merchantId: 3404590, status: "SUCCESS", token: "9895e0e6-cd7e-4635-9c33-fe52c337de09",
  iyziReferenceCode: "a5450da6", iyziEventType: "CHECKOUT_FORM_AUTH", iyziEventTime: 1766733201159, iyziPaymentId: 28157797 };
// Independent re-implementation of the documented formula.
const docSig = crypto.createHmac("sha256", SECRET)
  .update(SECRET + "CHECKOUT_FORM_AUTH" + "28157797" + "9895e0e6-cd7e-4635-9c33-fe52c337de09" + "123456789" + "SUCCESS").digest("hex");

describe("X-IYZ-SIGNATURE-V3 (HPP)", () => {
  it("accepts the documented signature, any hex case", () => { expect(verify(body, docSig)).toBe(true); expect(verify(body, docSig.toUpperCase())).toBe(true); });
  it("rejects missing header, tampered status, other secret", () => {
    expect(verify(body, null)).toBe(false);
    expect(verify({ ...body, status: "FAILURE" }, docSig)).toBe(false);
    expect(verify(body, crypto.createHmac("sha256", "x").update("y").digest("hex"))).toBe(false);
  });
});

describe("price form in the retrieve signature", () => {
  it("drops trailing decimal zeros like iyzico does", async () => {
    const { priceForSig } = await import("./iyzico");
    expect(["100.00", "10.50", "100", 100, "0.0", "120.05"].map(priceForSig)).toEqual(["100", "10.5", "100", "100", "0", "120.05"]);
  });
});
