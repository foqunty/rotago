import { NextResponse } from "next/server";
import { settle } from "@/lib/settle";
import { errText } from "@/lib/log";

// iyzico posts the browser back here with a token. We never trust the post itself: settle() asks iyzico.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const token = form?.get("token");
  const appUrl = process.env.APP_URL ?? new URL(req.url).origin;
  if (typeof token !== "string" || !token) return NextResponse.redirect(`${appUrl}/payment/failed`, 303);
  try {
    const r = await settle(token);
    const q = r.tripId ? `?trip=${encodeURIComponent(r.tripId)}` : "";
    // No payment id means the buyer left the form without a card attempt: treat as cancel.
    const page = r.ok ? "success" : r.attempted === false ? "cancelled" : "failed";
    return NextResponse.redirect(`${appUrl}/payment/${page}${q}${r.duplicate ? "&r=duplicate" : r.review ? "&r=review" : r.pending ? "&r=pending" : ""}`, 303);
  } catch (e) {
    console.error("callback", errText(e));
    return NextResponse.redirect(`${appUrl}/payment/failed?r=pending`, 303); // we can't tell if the card was charged
  }
}
