import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { AnswersSchema } from "@/lib/types";
import { generatePlan } from "@/lib/engine";
import { getFares, getPlaces } from "@/lib/data";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash } from "@/lib/session";
import { tripView } from "@/lib/view";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || body.consent !== true) return NextResponse.json({ error: "Açık rıza gerekli." }, { status: 400 });
  const parsed = AnswersSchema.safeParse(body.answers);
  if (!parsed.success) return NextResponse.json({ error: "Cevaplar geçersiz.", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  const places = getPlaces();
  const known = new Set(places.map((p) => p.id));
  const answers = { ...parsed.data, mustSee: parsed.data.mustSee.filter((id) => known.has(id)) };
  const ownerHash = await getOrCreateOwnerHash();
  const trip = {
    id: crypto.randomUUID(), ownerHash, answers, plan: generatePlan(places, answers, getFares()),
    createdAt: new Date().toISOString(), packageId: null,
    consent: { at: new Date().toISOString(), version: "kvkk-2026-12-15" },
  };
  store.saveTrip(trip);
  return NextResponse.json(tripView(trip), { status: 201 });
}
