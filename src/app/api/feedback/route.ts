import { NextResponse } from "next/server";
import { store } from "@/lib/store";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const msg = typeof b?.message === "string" ? b.message.trim().slice(0, 2000) : "";
  if (msg.length < 2) return NextResponse.json({ error: "Mesaj boş." }, { status: 400 });
  await store.addFeedback(msg);
  return NextResponse.json({ ok: true });
}
