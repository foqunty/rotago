import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { NextResponse } from "next/server";
import { AnswersSchema } from "@/lib/types";
import { cleanMustSee } from "@/lib/must-see";
import { plansFor } from "@/lib/plan-for";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, shareKey } from "@/lib/session";
import { plannedDays, tripView } from "@/lib/view";
import { hasFull, hasGroup, packagePrice, studentPrice } from "@/lib/packages";
import { validProof } from "@/lib/student";
import { limited } from "@/lib/ratelimit";

/** "Cevaplarını değiştir": the same trip rebuilt from new answers, without using one of the day's three plans.
 *  The city stays (otherwise one payment would buy plans anywhere) and a paid plan can't grow past the days paid for. */
export async function POST(req: Request, ctx: RouteContext<"/api/trips/[id]/edit">) {
  const t = pick(await getLang());
  const blocked = limited(req, "edit", 20, 24 * 60 * 60_000, t("Bugün bu planı çok kez değiştirdin. Yarın tekrar dene.", "You’ve changed this plan many times today. Try again tomorrow."));
  if (blocked) return blocked;
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: t("Bulunamadı.", "Not found.") }, { status: 404 });
  if (await store.activeCheckout(trip.id)) return NextResponse.json({ error: t("Ödeme sayfan açıkken plan değiştirilemez. Ödemeyi tamamla ya da en geç 30 dakika sonra tekrar dene.", "Your plan can’t change while a payment page is open. Finish paying, or try again within 30 minutes.") }, { status: 409 });
  const body = await req.json().catch(() => null);
  if (Array.isArray(body?.answers?.interests)) body.answers.interests = [...new Set(body.answers.interests)];
  const parsed = AnswersSchema.safeParse(body?.answers);
  if (!parsed.success) return NextResponse.json({ error: t("Cevaplar geçersiz.", "Some answers are invalid.") }, { status: 400 });
  // Unpaid: each edit is a new free day 1, so a few per trip (the daily 3-plan quota is the real limit). Paid: as often as wanted.
  const edits = (trip.answers.edits ?? 0) + 1;
  if (!hasFull(trip.packageId) && edits > 3) return NextResponse.json({ error: t("Bu planı 3 kez değiştirdin. Daha fazlası için yeni bir rota oluştur ya da tam planı aç.", "You’ve changed this plan 3 times. Make a new trip or unlock the full plan for more.") }, { status: 429 });
  const city = trip.answers.city ?? "İstanbul";
  if ((parsed.data.city ?? "İstanbul") !== city) return NextResponse.json({ error: t(`Bu plan ${city} için; başka il için yeni bir rota oluştur.`, `This plan is for ${city}; make a new trip for another province.`) }, { status: 400 });
  const todayTR = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  // A trip already under way may keep its own start date; any other date must be today or later.
  if (parsed.data.startDate < todayTR && parsed.data.startDate !== trip.answers.startDate) return NextResponse.json({ error: t("Başlangıç tarihi geçmişte. Bugün ya da sonrasını seç.", "The start date is in the past. Pick today or later.") }, { status: 400 });
  const istanbul = city === "İstanbul";
  // A school email checked once stays checked for this plan; unticking "Öğrenciyim" drops it.
  const studentEdu = parsed.data.student && (trip.answers.studentEdu === true || validProof(body?.studentProof, trip.ownerHash));
  const answers = { ...parsed.data, studentEdu, skip: trip.answers.skip, skipSteps: trip.answers.skipSteps, edits, group: parsed.data.people === 1 ? "solo" as const : parsed.data.group === "solo" ? "friends" as const : parsed.data.group,
    stay: istanbul ? parsed.data.stay : "unknown" as const, mustSee: cleanMustSee(parsed.data.mustSee, istanbul), base: istanbul ? undefined : parsed.data.base };
  let plans;
  try { plans = await plansFor(answers, new Date()); }
  catch { return NextResponse.json({ error: t("Bu ilin yer verisine şu an ulaşılamadı. Birazdan tekrar dene.", "This province's place data is unavailable right now. Try again shortly.") }, { status: 503 }); }
  // Started trip: past days come back empty, so the first day still ahead must have a stop.
  if (!plans.plan.days.find((d) => d.date >= todayTR)?.items.some((it) => it.kind !== "meal")) return NextResponse.json({ error: t("Bu cevaplarla ilk güne girecek yer kalmadı. Başka bir başlangıç tarihi dene.", "No stop fits the first day with these answers. Try another start date.") }, { status: 422 });
  const next = { ...trip, answers, ...plans };
  // The student price already paid stays valid if the box is unticked later.
  // Past days of a started trip come back empty but were paid for: count them, or a 3-day plan could grow to 5 for free.
  const counted = plannedDays(next) + next.plan.days.filter((d) => d.date < todayTR && !d.items.some((it) => it.kind !== "meal")).length;
  if (hasFull(trip.packageId) && packagePrice(trip.packageId!, counted, studentPrice(trip.answers) || studentPrice(answers)) > await store.paidTotal(trip.id)) {
    return NextResponse.json({ error: t("Bu değişiklik planı ödediğin gün sayısının üstüne çıkarıyor; gün sayısını azalt.", "This change adds days beyond what you paid for; choose fewer days.") }, { status: 409 });
  }
  if (!(await store.updatePlan(id, answers, next.plan, next.planEn, trip.packageId, trip.answers))) return NextResponse.json({ error: t("Planın bu sırada güncellendi; sayfayı yenileyip tekrar dene.", "Your plan changed meanwhile; reload and try again.") }, { status: 409 });
  const saved = (await store.getTrip(id)) ?? next;
  return NextResponse.json({ ...tripView(saved, await getLang()), ...(hasGroup(saved.packageId) ? { shareKey: shareKey(id) } : {}) }, { headers: { "Cache-Control": "private, no-store" } });
}
