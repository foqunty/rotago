import { notFound } from "next/navigation";
import Link from "next/link";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasFull, hasGroup } from "@/lib/packages";
import { getLang } from "@/lib/lang-server";
import { locale, pick, zoneLabel } from "@/lib/lang";
import { PrintButton } from "@/components/PrintButton";

export async function generateMetadata() { return { title: pick(await getLang())("Rotanı yazdır", "Print your trip"), robots: { index: false } }; }

export default async function PrintTrip(props: PageProps<"/trips/[id]/print">) {
  const { id } = await props.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  const lang = await getLang();
  const t = pick(lang);
  const k = (await props.searchParams).k;
  const shared = !!trip && hasGroup(trip.packageId) && validShareKey(trip.id, typeof k === "string" ? k : null); // Group share link
  if (!trip || (!shared && (!owner || !safeEqual(trip.ownerHash, owner)))) notFound();
  if (!hasFull(trip.packageId)) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-3xl font-bold text-pine">{t("Yazdırma tam planla açılır", "Printing is part of the full plan")}</h1>
        <Link className="btn btn-primary mt-6" href={`/trips/${id}#paywall`}>{t("Planına dön", "Back to your plan")}</Link>
      </div>
    );
  }
  const { answers } = trip;
  const plan = lang === "en" && trip.planEn ? trip.planEn : trip.plan;
  const created = new Date(trip.createdAt).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }); // YYYY-MM-DD in Türkiye, not UTC
  const status = { dogrulandi: t("doğrulandı", "verified"), tahmin: t("tahmin", "estimate"), bilinmiyor: t("bilinmiyor", "unknown") };
  return (
    <div className="mx-auto max-w-3xl px-6 py-8 bg-white">
      <div className="flex items-center justify-between no-print mb-6"><Link href={`/trips/${id}${shared ? `?k=${k}` : ""}`} className="underline">{t("Planına dön", "Back to your plan")}</Link><PrintButton /></div>
      <h1 className="font-display text-3xl font-bold text-pine">{t(`RotaGo · ${answers.city ?? "İstanbul"} rotası`, `RotaGo · ${answers.city ?? "Istanbul"} trip`)}</h1>
      <p className="text-sm mt-1">{t(`${answers.days} gün, ${answers.people} kişi · başlangıç ${plan.base.label} · oluşturma ${created}`, `${answers.days} day${answers.days === 1 ? "" : "s"}, ${answers.people} ${answers.people === 1 ? "person" : "people"} · start ${plan.base.label} · created ${created}`)}</p>
      {plan.days.map((d) => (
        <section key={d.index} className="mt-8 break-inside-avoid-page">
          <h2 className="font-display text-xl font-bold border-b-2 border-pine pb-1">{t(`${d.index + 1}. gün`, `Day ${d.index + 1}`)} · {new Date(d.date + "T12:00:00Z").toLocaleDateString(locale(lang), { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {zoneLabel(lang, d.zone)}</h2>
          <table className="w-full text-sm mt-2 tnum">
            <tbody>
              {d.items.map((it, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <td className="py-2 pr-3 whitespace-nowrap font-semibold">{it.start}–{it.end}</td>
                  <td className="py-2 pr-3">
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${it.lat},${it.lng}`} className="font-semibold underline">{it.name}</a>
                    {it.travel.minutes > 0 && <span className="block text-xs text-muted">{t("Öncesinde:", "Before:")} {it.travel.mode === "walk" ? t("yürüme", "walk") : it.travel.mode === "public" ? t("toplu taşıma", "public transport") : it.travel.mode === "car" ? t("araçla", "by car") : t("taksi", "taxi")} ~{it.travel.minutes} {t("dk", "min")}{it.travel.km ? `, ${it.travel.km.toLocaleString(lang === "en" ? "en-US" : "tr-TR")} km` : ""} {t("(tahmin)", "(estimate)")}</span>}
                    {it.reason && <span className="block text-xs text-muted">{it.reason}</span>}
                    {it.flags.map((f) => <span key={f} className="block text-xs">{f}</span>)}
                    {it.hoursVerified && it.hoursSource && <span className="block text-xs">{t("Resmî saat", "Official hours")}: {new URL(it.hoursSource).hostname}{it.hoursCheckedAt ? ` · ${t("kontrol", "checked")} ${it.hoursCheckedAt.slice(0, 10)}` : ""}</span>}
                  </td>
                  <td className="py-2 text-right">{it.cost.total == null ? status.bilinmiyor : <span className="whitespace-nowrap">{it.cost.total} TL</span>}<span className="block text-xs text-muted">{status[it.cost.status]}</span>{it.cost.note && it.kind !== "meal" && <span className="block text-xs text-muted max-w-48 ml-auto">{it.cost.note}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.warnings.map((w) => <p key={w} className="text-xs mt-1">⚠ {w}</p>)}
        </section>
      ))}
      <section className="mt-8 text-sm break-inside-avoid">
        <h2 className="font-display text-xl font-bold">{t("Bütçe", "Budget")}</h2>
        <p>{t(`Bütçe ${plan.totals.budgetTRY} TL · doğrulanmış girişler ${plan.totals.verifiedTRY} TL · ${trip.answers.visitor === "foreign" && plan.days.some((d) => d.items.some((x) => x.kind !== "meal" && x.cost.status === "tahmin" && x.cost.total)) ? "yemek ve euro bilet tahmini" : "yemek tahmini"} ${plan.totals.estimatedTRY} TL · ulaşım tahmini ${plan.totals.transportTRY == null ? "bilinmiyor" : `${plan.totals.transportTRY} TL`} · tasarruf ${plan.totals.savingsTRY} TL`, `Budget ${plan.totals.budgetTRY} TL · verified tickets ${plan.totals.verifiedTRY} TL · ${trip.answers.visitor === "foreign" && plan.days.some((d) => d.items.some((x) => x.kind !== "meal" && x.cost.status === "tahmin" && x.cost.total)) ? "food and euro tickets estimate" : "food estimate"} ${plan.totals.estimatedTRY} TL · transport estimate ${plan.totals.transportTRY == null ? "unknown" : `${plan.totals.transportTRY} TL`} · saved ${plan.totals.savingsTRY} TL`)}</p>
        {(() => { const n = plan.days.flatMap((d) => d.items).find((x) => x.kind === "meal" && x.cost.note)?.cost.note; return n ? <p>{n}</p> : null; })()}
        {hasGroup(trip.packageId) && answers.people > 1 && ((sum) => <p>{t(`Kişi başı yaklaşık ${Math.round(sum / answers.people).toLocaleString("tr-TR")} TL (tahmin; ücreti bilinmeyen kalemler dahil değil).`, `About ${Math.round(sum / answers.people).toLocaleString("en-US")} TL per person (estimate; items with unknown prices not included).`)}</p>)(plan.totals.verifiedTRY + plan.totals.estimatedTRY + (plan.totals.transportTRY ?? 0))}
        {plan.totals.unknownCount > 0 && <p>{t(`${plan.totals.unknownCount} kalemin ücreti bilinmiyor ve toplama eklenmedi.`, `${plan.totals.unknownCount} ${plan.totals.unknownCount === 1 ? "item has an unknown price and isn’t" : "items have unknown prices and aren’t"} in the total.`)}</p>}
        {plan.adjustments.map((a) => <p key={a}>{a}</p>)}
        <p className="mt-3 text-xs text-muted">{answers.city && answers.city !== "İstanbul" ? t("Resmî kaynağı yazan duraklar dışında açılış saatleri, giriş ve ulaşım ücretleri doğrulanmadı, gitmeden kontrol et. Yol süreleri kuş uçuşu mesafeye dayalı tahmindir.", "Except where an official source is shown, opening hours, tickets and transport fares are not verified, so check before you go. Travel times are estimates based on straight-line distance.") : t("“doğrulandı” yazan saat ve ücretler resmî kaynaktan kontrol tarihiyle alınmıştır, diğerleri tahmin ya da bilinmiyor; gitmeden önce yerin sayfasından güncelliğini kontrol et. Yol süreleri kuş uçuşu mesafeye dayalı tahmindir.", "Hours and prices marked verified come from official sources with a check date; the rest are estimates or unknown. Confirm on the place’s own page before you go. Travel times are estimates based on straight-line distance.")}</p>
      </section>
    </div>
  );
}
