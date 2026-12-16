import { NextResponse } from "next/server";
import { getLang } from "@/lib/lang-server";
import { store } from "@/lib/store";
import { limited } from "@/lib/ratelimit";
import { forwardMessage, replyAddress } from "@/lib/mail";

export async function POST(req: Request) {
  const blocked = limited(req, "feedback", 40, 10 * 60_000, /* a class on one Wi-Fi shares an IP */ "Çok fazla mesaj gönderdin. Birkaç dakika sonra tekrar dene.");
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  const msg = typeof b?.message === "string" ? b.message.trim().slice(0, 2000) : "";
  if (msg.length < 2) return NextResponse.json({ error: (await getLang()) === "en" ? "The message is empty." : "Mesaj boş." }, { status: 400 });
  const reply = replyAddress(b?.replyTo);
  const mailed = await forwardMessage(reply ? `${msg}\n\nCevap adresi: ${reply}` : msg, reply);
  // The reply address is stored only when the e-mail didn't go out, so the team can still answer from /stats.
  await store.addFeedback(reply && !mailed ? `${msg}\n\nCevap adresi: ${reply}` : msg);
  return NextResponse.json({ ok: true });
}
