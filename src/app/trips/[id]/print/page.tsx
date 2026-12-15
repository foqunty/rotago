import { notFound } from "next/navigation";
import Link from "next/link";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { hasFull } from "@/lib/packages";
import { STATUS_LABEL } from "@/lib/engine";
import { ZONE_LABEL } from "@/lib/types";
import { PrintButton } from "@/components/PrintButton";

export const metadata = { title: "Rotanı yazdır", robots: { index: false } };

export default async function PrintTrip(props: PageProps<"/trips/[id]/print">) {
  const { id } = await props.params;
  const owner = await getOwnerHash();
  const trip = store.getTrip(id);
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) notFound();
  if (!hasFull(trip.packageId)) {
    return (
      <div className="mx-auto max-w-xl px-5 pt-16 text-center">
        <h1 className="font-display text-3xl font-bold text-forest">Yazdırma tam planla açılır</h1>
        <Link className="btn btn-primary mt-6" href={`/trips/${id}#paywall`}>Planına dön</Link>
      </div>
    );
  }
  const { plan, answers } = trip;
  return (
    <div className="mx-auto max-w-3xl px-6 py-8 bg-white">
      <div className="flex items-center justify-between no-print mb-6"><Link href={`/trips/${id}`} className="underline">Planına dön</Link><PrintButton /></div>
      <h1 className="font-display text-3xl font-bold text-forest">RotaGo · İstanbul rotası</h1>
      <p className="text-sm mt-1">{answers.days} gün, {answers.people} kişi · başlangıç {plan.base.label} · oluşturma {trip.createdAt.slice(0, 10)}</p>
      {plan.days.map((d) => (
        <section key={d.index} className="mt-8 break-inside-avoid-page">
          <h2 className="font-display text-xl font-bold border-b-2 border-forest pb-1">{d.index + 1}. gün · {new Date(d.date + "T12:00:00Z").toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" })} · {ZONE_LABEL[d.zone]}</h2>
          <table className="w-full text-sm mt-2 tnum">
            <tbody>
              {d.items.map((it, i) => (
                <tr key={i} className="border-b border-line align-top">
                  <td className="py-2 pr-3 whitespace-nowrap font-semibold">{it.start}–{it.end}</td>
                  <td className="py-2 pr-3">
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${it.lat},${it.lng}`} className="font-semibold underline">{it.name}</a>
                    {it.travel.minutes > 0 && <span className="block text-xs text-muted">Öncesinde: {it.travel.mode === "walk" ? "yürüme" : it.travel.mode === "public" ? "toplu taşıma" : "taksi"} ~{it.travel.minutes} dk (tahmin)</span>}
                    {it.flags.map((f) => <span key={f} className="block text-xs">{f}</span>)}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">{it.cost.total == null ? "bilinmiyor" : `${it.cost.total} TL`}<span className="block text-xs text-muted">{STATUS_LABEL[it.cost.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.warnings.map((w) => <p key={w} className="text-xs mt-1">⚠ {w}</p>)}
        </section>
      ))}
      <section className="mt-8 text-sm break-inside-avoid">
        <h2 className="font-display text-xl font-bold">Bütçe</h2>
        <p>Bütçe {plan.totals.budgetTRY} TL · doğrulanmış girişler {plan.totals.verifiedTRY} TL · yemek tahmini {plan.totals.estimatedTRY} TL · ulaşım tahmini {plan.totals.transportTRY} TL · tasarruf {plan.totals.savingsTRY} TL</p>
        {plan.adjustments.map((a) => <p key={a}>{a}</p>)}
        <p className="mt-3 text-xs text-muted">Saat ve ücretler resmî kaynaklardan kontrol tarihiyle alınmıştır; gitmeden önce yerin sayfasından güncelliğini kontrol et. Yol süreleri kuş uçuşu mesafeye dayalı tahmindir.</p>
      </section>
    </div>
  );
}
