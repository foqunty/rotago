import { NextResponse } from "next/server";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { allow, limited } from "@/lib/ratelimit";
import { getOrCreateOwnerHash } from "@/lib/session";
import { isEdu, issueCode } from "@/lib/student";
import { mailReady, sendMail } from "@/lib/mail";

/** Sends a 6-digit code to a school address (.edu / .edu.xx). Returns a signed token; the address is not stored. */
export async function POST(req: Request) {
  const t = pick(await getLang());
  const blocked = limited(req, "student-code", 5, 10 * 60_000, t("Çok fazla kod istendi. 10 dakika sonra tekrar dene.", "Too many codes requested. Try again in 10 minutes."));
  if (blocked) return blocked;
  const email = (await req.json().catch(() => null))?.email;
  if (!isEdu(email)) return NextResponse.json({ error: t("Okul e-postan .edu ya da .edu.tr ile bitmeli.", "Your school email must end in .edu or .edu.tr.") }, { status: 400 });
  // shortcut: per-instance memory like limited(); a shared store (Supabase) would make both limits global.
  const to = email.trim().toLowerCase(), owner = await getOrCreateOwnerHash();
  // 3 an hour per browser and address, 10 an hour per address overall: a stranger can't use up the student's own tries.
  if (!allow(`student-to:${owner}:${to}`, 3, 60 * 60_000).ok || !allow(`student-to:${to}`, 10, 60 * 60_000).ok) return NextResponse.json({ error: t("Bu adrese çok fazla kod gönderildi. Bir saat sonra tekrar dene.", "Too many codes sent to this address. Try again in an hour.") }, { status: 429 });
  if (!mailReady()) return NextResponse.json({ error: t("Öğrenci doğrulaması henüz açılmadı; şimdilik normal fiyat geçerli.", "Student verification isn't open yet; the normal price applies for now.") }, { status: 503 });
  const { code, token } = issueCode(email, owner);
  const ok = await sendMail(email.trim(), t("RotaGo öğrenci kodun", "Your RotaGo student code"),
    t(`RotaGo öğrenci fiyatı için kodun: ${code}\n\n15 dakika geçerli. Bu isteği sen yapmadıysan bu e-postayı yok say.`, `Your RotaGo student price code: ${code}\n\nValid for 15 minutes. If you didn't ask for it, ignore this email.`));
  if (!ok) return NextResponse.json({ error: t("Kod gönderilemedi. Biraz sonra tekrar dene.", "The code couldn't be sent. Try again shortly.") }, { status: 502 });
  return NextResponse.json({ token });
}
