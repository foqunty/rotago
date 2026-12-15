import { NextResponse } from "next/server";
import { verifyHppWebhook } from "@/lib/iyzico";
import { settle } from "@/lib/settle";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  const raw = await req.text();
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  const header = req.headers.get("x-iyz-signature-v3");
  const valid = verifyHppWebhook(body, header);
  // Evidence log for the demo: did iyzico's notification arrive, and was it signed? Never stores the signature itself.
  store.addEvent({ name: "webhook_received", sid: "iyzico", at: new Date().toISOString(), props: {
    signed: !!header, valid, status: String(body.status ?? ""), eventType: String(body.iyziEventType ?? ""),
    order: String(body.paymentConversationId ?? "").slice(0, 8),
  } });
  if (!valid) return NextResponse.json({ error: header ? "invalid signature" : "missing signature" }, { status: 401 });
  if (body.status === "SUCCESS" && typeof body.token === "string") {
    // Even with a valid signature, re-check with iyzico; grant() is idempotent so a repeat event is harmless.
    try { await settle(body.token); } catch (e) {
      console.error("webhook settle", e);
      return NextResponse.json({ error: "retry" }, { status: 500 }); // iyzico retries non-2xx
    }
  }
  return NextResponse.json({ received: true });
}
