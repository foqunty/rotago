import { NextResponse } from "next/server";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { allow, limited } from "@/lib/ratelimit";
import { checkCode, isEdu, issueProof, tokenMac } from "@/lib/student";
import { getOrCreateOwnerHash } from "@/lib/session";

/** Checks the code; a right one returns a proof the plan request carries (tied to this browser, valid 24 h). */
export async function POST(req: Request) {
  const t = pick(await getLang());
  const blocked = limited(req, "student-verify", 10, 10 * 60_000, t("Çok fazla deneme. 10 dakika sonra tekrar dene.", "Too many tries. Try again in 10 minutes."));
  if (blocked) return blocked;
  const b = await req.json().catch(() => null);
  const owner = await getOrCreateOwnerHash(), mac = tokenMac(b?.token);
  if (!mac) return NextResponse.json({ error: t("Kod yanlış ya da süresi doldu.", "The code is wrong or has expired.") }, { status: 400 });
  // At most 5 guesses per issued code (per instance; the per-IP limit above is the other half).
  if (!allow(`student-token:${mac}`, 5, 15 * 60_000).ok) return NextResponse.json({ error: t("Bu kod için çok fazla deneme. Yeni kod iste.", "Too many tries for this code. Ask for a new one.") }, { status: 429 });
  if (!isEdu(b?.email) || !checkCode(b.email, String(b?.code ?? "").trim(), String(b?.token ?? ""), owner)) return NextResponse.json({ error: t("Kod yanlış ya da süresi doldu.", "The code is wrong or has expired.") }, { status: 400 });
  return NextResponse.json({ proof: issueProof(owner) });
}
