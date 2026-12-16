import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const day = (n: number) => ({ index: n, items: [{ kind: "visit" }] });
const state = { trip: null as null | Record<string, unknown>, order: null as null | Record<string, unknown>, review: 0, granted: 0, paid: null as null | number, grant: "new" as string };
vi.mock("./store", () => ({ store: {
  getOrderByToken: async () => state.order,
  getTrip: async () => state.trip,
  getOrder: async () => state.order,
  markReview: async () => { state.review++; },
  failOrder: async () => {}, retireCheckout: async () => {}, addEvent: async () => {},
  grant: async () => { state.granted++; return state.grant; },
} }));
vi.mock("./iyzico", () => ({ retrievePayment: async () => ({ ok: true, currency: "TRY", paidPrice: state.paid ?? state.order!.amountTRY, price: state.paid ?? state.order!.amountTRY, paymentId: "p1" }) }));
import { settle } from "./settle";

const tripWith = (days: number, packageId: string | null = null, student = false) => ({ id: "t", packageId, answers: { student, studentEdu: student }, plan: { days: Array.from({ length: days }, (_, i) => day(i)) } });

describe("settle checks the plan still matches what was paid", () => {
  beforeEach(() => { state.review = 0; state.granted = 0; state.paid = null; state.grant = "new"; });
  it("grants when the price still matches", async () => {
    state.trip = tripWith(5); state.order = { id: "o", tripId: "t", packageId: "tam", amountTRY: 100, status: "pending" };
    expect((await settle("tok")).ok).toBe(true);
    expect(state.granted).toBe(1);
  });
  it("holds for review when the plan grew after the link was opened", async () => {
    state.trip = tripWith(8); state.order = { id: "o", tripId: "t", packageId: "tam", amountTRY: 100, status: "pending" };
    const r = await settle("tok");
    expect(r.ok).toBe(false);
    expect(r.review).toBe(true);
    expect(state.granted).toBe(0);
  });
  it("grants when the plan got smaller (cheaper) during payment", async () => {
    state.trip = tripWith(5); state.order = { id: "o", tripId: "t", packageId: "tam", amountTRY: 140, status: "pending" };
    expect((await settle("tok")).ok).toBe(true);
    expect(state.review).toBe(0);
  });
  it("a calendar checkout at full price after Tam was bought in another tab goes to review", async () => {
    state.trip = tripWith(5, "tam"); state.order = { id: "o", tripId: "t", packageId: "tam-takvim", amountTRY: 160, status: "pending" };
    expect((await settle("tok")).review).toBe(true);
    expect(state.granted).toBe(0);
  });
  it("calendar upgrade pays the difference and a repeated callback isn't sent to review", async () => {
    state.trip = tripWith(5, "tam"); state.order = { id: "o", tripId: "t", packageId: "tam-takvim", amountTRY: 60, status: "pending" };
    expect((await settle("tok")).ok).toBe(true);
    state.trip = tripWith(5, "tam-takvim"); state.order = { ...state.order, status: "paid" };
    expect((await settle("tok")).ok).toBe(true);
    expect(state.review).toBe(0);
  });
  it("a successful payment with the wrong amount goes to review, never a retry", async () => {
    state.trip = tripWith(5); state.order = { id: "o3", tripId: "t", packageId: "tam", amountTRY: 100, status: "pending" }; state.paid = 90;
    const r = await settle("tok");
    expect(r.review).toBe(true);
    expect(state.review).toBe(1);
  });
  it("two orders confirmed at once: the one the database flags as duplicate goes to review", async () => {
    state.trip = tripWith(5); state.order = { id: "o4", tripId: "t", packageId: "tam", amountTRY: 100, status: "pending" }; state.grant = "duplicate";
    const r = await settle("tok");
    expect(r.ok).toBe(false);
    expect(r.duplicate).toBe(true);
  });
  it("a plan deleted between the price check and the grant: refund review, not 'plan not found'", async () => {
    const t = tripWith(5); let reads = 0;
    state.order = { id: "o6", tripId: "t", packageId: "tam", amountTRY: 100000, status: "pending" }; state.grant = false as never; // store maps the RPC's "none" to false; a smaller plan than paid for is fine
    const { store } = await import("./store");
    const orig = store.getTrip; store.getTrip = async () => (reads++ ? null : t) as never; // deleted before the re-read
    try {
      const r = await settle("tok");
      expect(r.ok).toBe(false);
      expect(r.review).toBe(true);
      expect(r.reason).toContain("silinmiş");
    } finally { store.getTrip = orig; }
  });
  it("a payment for a plan deleted meanwhile is held for refund, never 'try again'", async () => {
    state.trip = null; state.order = { id: "o5", tripId: "t", packageId: "tam", amountTRY: 100, status: "pending" };
    const r = await settle("tok");
    expect(r.ok).toBe(false);
    expect(r.review).toBe(true);
  });
  it("a second order paid after the package is already open goes to review, not a silent grant", async () => {
    state.trip = tripWith(5, "tam"); state.order = { id: "o2", tripId: "t", packageId: "tam", amountTRY: 100, status: "failed" };
    const r = await settle("tok");
    expect(r.review).toBe(true);
    expect(state.granted).toBe(0);
  });
});

describe("settle: student price", () => {
  it("a student's 60 TL Tam is granted, a non-student's 60 TL is held for review", async () => {
    state.review = 0; state.granted = 0;
    state.trip = tripWith(3, null, true); state.order = { id: "o", tripId: "t", packageId: "tam", amountTRY: 60, status: "pending" };
    expect((await settle("tok")).ok).toBe(true);
    state.review = 0;
    state.trip = tripWith(3, null, false); state.order = { id: "o", tripId: "t", packageId: "tam", amountTRY: 60, status: "pending" };
    await settle("tok"); expect(state.review).toBe(1);
  });
});
