import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { AnswersSchema } from "@/lib/types";
import { cleanMustSee } from "@/lib/must-see";
import { plansFor } from "@/lib/plan-for";
import { store } from "@/lib/store";
import { getOrCreateOwnerHash, getOwnerHash } from "@/lib/session";
import { googleLoginReady } from "@/lib/google-auth";
import { tripView } from "@/lib/view";
import { limited } from "@/lib/ratelimit";
import { validProof } from "@/lib/student";

/** Plans this browser can still make today (wizard shows it up front instead of failing at the last step). */
export async function GET() {
  const o = await getOwnerHash();
  return NextResponse.json({ left: o ? Math.max(0, 3 - await store.recentTrips(o)) : 3 });
}

export async function POST(req: Request) {
  const t = pick(await getLang());
  // Per-IP backstop for the cookie quota below; 40 so a classroom or demo Wi-Fi sharing one IP still works (clearing cookies or parallel requests can't mint unlimited plans).
  const blocked = limited(req, "trips", 40, 24 * 60 * 60_000, t("Bu bağlantıdan son 24 saatte çok fazla plan oluşturuldu. Biraz sonra tekrar dene.", "Too many plans from this connection in the last 24 hours. Try again later."));
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  if (!body || body.consent !== true) return NextResponse.json({ error: t("Açık rıza gerekli.", "Explicit consent is required.") }, { status: 400 });
  if (Array.isArray(body.answers?.interests)) body.answers.interests = [...new Set(body.answers.interests)]; // a repeat is dropped, not a 400
  const parsed = AnswersSchema.safeParse(body.answers);
  if (!parsed.success) return NextResponse.json({ error: t("Cevaplar geçersiz.", "Some answers are invalid."), issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  // Must-see: İstanbul catalog ids, or saved OSM places in other provinces. A base (where they stay) only steers provincial plans.
  const istanbul = (parsed.data.city ?? "İstanbul") === "İstanbul";
  const answers = { ...parsed.data, studentEdu: false, skip: undefined, skipSteps: undefined, edits: undefined, group: parsed.data.people === 1 ? "solo" as const : parsed.data.group === "solo" ? "friends" as const : parsed.data.group, // people and group can't disagree (the planner scores by group)
    interests: [...new Set(parsed.data.interests)], stay: istanbul ? parsed.data.stay : "unknown" as const, mustSee: cleanMustSee(parsed.data.mustSee, istanbul), base: istanbul ? undefined : parsed.data.base };
  // A new plan can't start in the past (Türkiye date, UTC+3); older saved trips with past dates are still swapped elsewhere.
  const todayTR = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  if (answers.startDate < todayTR) return NextResponse.json({ error: t("Başlangıç tarihi geçmişte. Bugün ya da sonrasını seç.", "The start date is in the past. Pick today or later.") }, { status: 400 });
  const T0 = performance.now();
  // With accounts on, a new plan needs a Google account (browsing, Keşfet and "Bugün" stay open to guests).
  if (googleLoginReady()) {
    const o = await getOwnerHash();
    if (!o || !(await store.authUsers(o)).length) return NextResponse.json({ error: t("Rotanı oluşturmak için hesap aç ya da giriş yap; cevapların kaybolmaz.", "Sign up or sign in to create your trip; your answers are kept."), login: true }, { status: 401 });
  }
  const ownerHash = await getOrCreateOwnerHash();
  answers.studentEdu = answers.student && validProof(body.studentProof, ownerHash); // never from the request body
  // shortcut: quota is per browser cookie; clearing cookies resets it. Real accounts would close this.
  // The quota query runs while the plan is built (the plan is CPU, the query is network); its answer is checked before saving.
  const quota = store.recentTrips(ownerHash); quota.catch(() => {}); let Tq = 0; quota.then(() => { Tq = performance.now(); }, () => {}); // awaited below; this only keeps an early 503 return from leaving it unhandled
  const T1 = performance.now(), createdAt = new Date();
  let plans;
  try { plans = await plansFor(answers, createdAt); }
  catch { return NextResponse.json({ error: t("Bu ilin yer verisine şu an ulaşılamadı. Birazdan tekrar dene.", "This province's place data is unavailable right now. Try again shortly.") }, { status: 503 }); }
  const Tp = performance.now();
  if (await quota >= 3) return NextResponse.json({ code: "browser", error: t("Son 24 saatte bu tarayıcıyla 3 plan oluşturdun. İlki 24 saati doldurunca yenisini oluşturabilirsin; şimdilik mevcut planlarını açabilirsin.", "You’ve created 3 plans in this browser in the last 24 hours. You can make a new one once the first is 24 hours old; for now, open your existing plans.") }, { status: 429 });
  // Today chosen too late for any stop: day one would be an empty free preview. Not saved, so no quota is used.
  if (!plans.plan.days[0]?.items.some((it) => it.kind !== "meal")) {
    // Day one is the free preview: never save a plan whose first day is empty (any date), no quota used.
    return NextResponse.json({ error: answers.startDate === todayTR ? t("Bugün için artık plana girecek yer kalmadı. Başlangıcı yarın yap.", "It’s too late today for any stop. Start the plan tomorrow.") : t("İlk gün için açık yer bulunamadı. Başka bir başlangıç tarihi dene.", "No open places fit the first day. Try another start date.") }, { status: 422 });
  }
  // A plan with no stop at all is not saved, so it neither shows an empty page nor uses up one of the day's three plans.
  if (!plans.plan.days.some((d) => d.items.some((it) => it.kind !== "meal"))) {
    return NextResponse.json({ error: t("Bu seçimlerle plana girecek yer bulunamadı. Başka bir başlangıç tarihi ya da il dene.", "No places fit these choices. Try another start date or province.") }, { status: 422 });
  }
  const T2 = performance.now();
  const trip = {
    id: crypto.randomUUID(), ownerHash, answers, ...plans,
    createdAt: createdAt.toISOString(), packageId: null,
    consent: { at: new Date().toISOString(), version: "kvkk-2026-12-15" },
  };
  // Two parallel POSTs can both pass the check above: the store checks the quota again in the same step as the save.
  if (!(await store.saveTrip(trip, 3))) {
    return NextResponse.json({ code: "browser", error: t("Son 24 saatte bu tarayıcıyla 3 plan oluşturdun.", "You made 3 plans with this browser in the last 24 hours.") }, { status: 429 });
  }
  const T3 = performance.now(); // Server-Timing: which part of plan creation is slow (browser devtools shows it)
  return NextResponse.json(tripView(trip, await getLang()), { status: 201, headers: { "Server-Timing": `setup;dur=${Math.round(T1 - T0)}, quota;dur=${Math.round(Tq - T1)}, plan;dur=${Math.round(Tp - T1)}, save;dur=${Math.round(T3 - T2)}` } });
}
