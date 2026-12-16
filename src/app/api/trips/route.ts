import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { AnswersSchema } from "@/lib/types";
import { getPlaces } from "@/lib/data";
import { plansFor } from "@/lib/plan-for";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash } from "@/lib/session";
import { tripView } from "@/lib/view";
import { limited } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const t = pick(await getLang());
  // Per-IP backstop for the cookie quota below; 40 so a classroom or demo Wi-Fi sharing one IP still works (clearing cookies or parallel requests can't mint unlimited plans).
  const blocked = limited(req, "trips", 40, 24 * 60 * 60_000, t("Bu bağlantıdan bugün çok fazla plan oluşturuldu. Yarın tekrar dene.", "Too many plans from this connection today. Try again tomorrow."));
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  if (!body || body.consent !== true) return NextResponse.json({ error: t("Açık rıza gerekli.", "Explicit consent is required.") }, { status: 400 });
  const parsed = AnswersSchema.safeParse(body.answers);
  if (!parsed.success) return NextResponse.json({ error: t("Cevaplar geçersiz.", "Some answers are invalid."), issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  const places = getPlaces();
  const known = new Set(places.map((p) => p.id));
  // Must-see ids are İstanbul places; another province has none to pick.
  const istanbul = (parsed.data.city ?? "İstanbul") === "İstanbul";
  const answers = { ...parsed.data, stay: istanbul ? parsed.data.stay : "unknown" as const, mustSee: istanbul ? parsed.data.mustSee.filter((id) => known.has(id)) : [] };
  const ownerHash = await getOrCreateOwnerHash();
  // shortcut: quota is per browser cookie; clearing cookies resets it. Real accounts would close this.
  if (await store.recentTrips(ownerHash) >= 3) return NextResponse.json({ error: t("Bugün bu tarayıcıyla 3 plan oluşturdun. Yeni plan için yarın tekrar dene ya da mevcut planını aç.", "You’ve created 3 plans in this browser today. Try again tomorrow or open an existing plan.") }, { status: 429 });
  const createdAt = new Date();
  let plans;
  try { plans = await plansFor(answers, createdAt); }
  catch { return NextResponse.json({ error: t("Bu ilin yer verisine şu an ulaşılamadı. Birazdan tekrar dene.", "This province's place data is unavailable right now. Try again shortly.") }, { status: 503 }); }
  // A plan with no stop at all is not saved, so it neither shows an empty page nor uses up one of the day's three plans.
  if (!plans.plan.days.some((d) => d.items.some((it) => it.kind !== "meal"))) {
    return NextResponse.json({ error: t("Bu seçimlerle plana girecek yer bulunamadı. Başka bir başlangıç tarihi ya da il dene.", "No places fit these choices. Try another start date or province.") }, { status: 422 });
  }
  const trip = {
    id: crypto.randomUUID(), ownerHash, answers, ...plans,
    createdAt: createdAt.toISOString(), packageId: null,
    consent: { at: new Date().toISOString(), version: "kvkk-2026-12-15" },
  };
  await store.saveTrip(trip);
  return NextResponse.json(tripView(trip, await getLang()), { status: 201 });
}
