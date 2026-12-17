import { NextResponse } from "next/server";
import { verifyHppWebhook } from "@/lib/iyzico";
import { settle } from "@/lib/settle";
import { store } from "@/lib/store";
import { paymentsEnabled } from "@/lib/iyzico";
import { limited } from "@/lib/ratelimit";
import { errText } from "@/lib/log";

export async function POST(req: Request) {
  if (!paymentsEnabled()) return NextResponse.json({ error: "payments disabled" }, { status: 503 });
  // Unauthenticated endpoint that writes a log row per request: cap it so nobody can flood analytics_events.
  const blocked = limited(req, "webhook", 120, 60_000, "Too many requests.");
  if (blocked) return blocked;
  const raw = await req.text();
  if (raw.length > 16_000) return NextResponse.json({ error: "too large" }, { status: 413 });
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  const header = req.headers.get("x-iyz-signature-v3");
  const valid = verifyHppWebhook(body, header);
  // Evidence log for the demo: did iyzico's notification arrive, and was it signed? Never stores the signature itself.
  // A failing log write must never stop the payment from being settled.
  await store.addEvent({ name: "webhook_received", sid: "iyzico", at: new Date().toISOString(), props: {
    // Unverified bodies are attacker-controlled: log only fixed booleans for them, and short fields otherwise.
    signed: !!header, valid,
    ...(valid ? { status: String(body.status ?? "").slice(0, 24), eventType: String(body.iyziEventType ?? "").slice(0, 32),
      order: String(body.paymentConversationId ?? "").slice(0, 8) } : {}),
  } }).catch(() => {});
  if (!valid) return NextResponse.json({ error: header ? "invalid signature" : "missing signature" }, { status: 401 });
  // Every verified status goes through settle(): SUCCESS unlocks, FAILURE / fraud rejection closes a review.
  if (typeof body.token === "string") {
    // Even with a valid signature, re-check with iyzico; grant() is idempotent so a repeat event is harmless.
    try {
      const r = await settle(body.token);
      // No final answer from iyzico yet: a non-2xx makes iyzico send the event again, so a charged card doesn't stay locked.
      if (r.pending) return NextResponse.json({ error: "pending, retry" }, { status: 503 });
    } catch (e) {
      console.error("webhook settle", errText(e));
      return NextResponse.json({ error: "retry" }, { status: 500 }); // iyzico retries non-2xx
    }
  }
  return NextResponse.json({ received: true });
}
