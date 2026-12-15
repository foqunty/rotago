import { NextResponse } from "next/server";
import { verifyHppWebhook } from "@/lib/iyzico";
import { settle } from "@/lib/settle";

export async function POST(req: Request) {
  const raw = await req.text();
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  if (!verifyHppWebhook(body, req.headers.get("x-iyz-signature-v3"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  if (body.status === "SUCCESS" && typeof body.token === "string") {
    // Even with a valid signature, re-check with iyzico; grant() is idempotent so a repeat event is harmless.
    try { await settle(body.token); } catch (e) {
      console.error("webhook settle", e);
      return NextResponse.json({ error: "retry" }, { status: 500 }); // iyzico retries non-2xx
    }
  }
  return NextResponse.json({ received: true });
}
