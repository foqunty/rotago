import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { AnswersSchema } from "@/lib/types";
import { generatePlan } from "@/lib/engine";
import { getFares, getPlaces } from "@/lib/data";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash } from "@/lib/session";
import { tripView } from "@/lib/view";

export async function POST(req: Request) {
  const t = pick(await getLang());
  const body = await req.json().catch(() => null);
  if (!body || body.consent !== true) return NextResponse.json({ error: t("Açık rıza gerekli.", "Explicit consent is required.") }, { status: 400 });
  const parsed = AnswersSchema.safeParse(body.answers);
  if (!parsed.success) return NextResponse.json({ error: t("Cevaplar geçersiz.", "Some answers are invalid."), issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  const places = getPlaces();
  const known = new Set(places.map((p) => p.id));
  const answers = { ...parsed.data, mustSee: parsed.data.mustSee.filter((id) => known.has(id)) };
  const ownerHash = await getOrCreateOwnerHash();
  // shortcut: quota is per browser cookie; clearing cookies resets it. Real accounts would close this.
  if (await store.recentTrips(ownerHash) >= 3) return NextResponse.json({ error: t("Bugün bu tarayıcıyla 3 plan oluşturdun. Yeni plan için yarın tekrar dene ya da mevcut planını aç.", "You’ve created 3 plans in this browser today. Try again tomorrow or open an existing plan.") }, { status: 429 });
  const trip = {
    id: crypto.randomUUID(), ownerHash, answers, plan: generatePlan(places, answers, getFares()), planEn: generatePlan(places, answers, getFares(), "en"),
    createdAt: new Date().toISOString(), packageId: null,
    consent: { at: new Date().toISOString(), version: "kvkk-2026-12-15" },
  };
  await store.saveTrip(trip);
  return NextResponse.json(tripView(trip, await getLang()), { status: 201 });
}
