"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { use, useCallback, useEffect, useMemo, useState } from "react";
import type { TripView } from "@/lib/view";
import { STATUS_LABEL } from "@/lib/engine";
import { PACKAGES } from "@/lib/packages";
import { ZONE_LABEL } from "@/lib/types";
import { directionsUrl, track } from "@/lib/client";

const TripMap = dynamic(() => import("@/components/TripMap"), { ssr: false, loading: () => <div className="h-72 md:min-h-[480px] rounded-2xl bg-tint animate-pulse" /> });

const DAY_COLORS = ["#1F3D2B", "#A1381C", "#3A6EA5", "#8A5A9E", "#B8860B"];
const MODE = { walk: "Yürüyerek", public: "Toplu taşıma", taxi: "Taksi" } as const;
const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });

export default function TripPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const [trip, setTrip] = useState<TripView | null>(null);
  const [err, setErr] = useState<"notfound" | "error" | null>(null);
  const [day, setDay] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [payErr, setPayErr] = useState("");

  useEffect(() => {
    const load = () => fetch(`/api/trips/${id}`, { cache: "no-store" })
      .then(async (r) => { if (r.status === 404) setErr("notfound"); else if (!r.ok) setErr("error"); else setTrip(await r.json()); })
      .catch(() => setErr("error"));
    load();
    // Coming back from iyzico with the browser's back button restores a stale page: reset and re-check the lock.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { setPaying(null); load(); } };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [id]);
  useEffect(() => { if (trip) track(trip.unlocked ? "itinerary_unlocked" : "preview_viewed", { trip: trip.id.slice(0, 8) }); }, [trip]);

  const d = trip?.days[day];
  const pins = useMemo(() => (d ? d.items.map((it, i) => ({ lat: it.lat, lng: it.lng, label: `${i + 1}. ${it.name}`, n: i + 1, color: DAY_COLORS[day % 5], selected: sel === i })) : []), [d, day, sel]);
  const onSelect = useCallback((i: number) => { setSel(i); document.getElementById(`stop-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, []);

  async function buy(packageId: string) {
    setPaying(packageId); setPayErr("");
    track("package_selected", { packageId });
    try {
      const r = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tripId: id, packageId }) });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error ?? "Ödeme sayfası açılamadı.");
      track("checkout_started", { packageId });
      window.location.assign(j.url);
    } catch (e) {
      setPayErr(e instanceof Error ? e.message : "Ödeme sayfası açılamadı.");
      setPaying(null);
    }
  }

  if (err === "notfound") return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <h1 className="font-display text-3xl font-bold text-pine">Bu rota bulunamadı</h1>
      <p className="mt-2 text-ink/80">Rotalar onları oluşturan tarayıcıya bağlıdır. Başka bir cihazdaysan ya da verini sildiysen yeni bir rota oluştur.</p>
      <Link className="btn btn-primary mt-6" href="/onboarding">Yeni rota oluştur</Link>
    </div>
  );
  if (err) return <div className="mx-auto max-w-xl px-5 pt-16 text-center"><p>Rota yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p></div>;
  if (!trip || !d) return <div className="mx-auto max-w-6xl px-5 pt-10"><div className="h-10 w-64 bg-tint rounded animate-pulse" /><div className="mt-6 h-96 bg-tint/60 rounded-2xl animate-pulse" /></div>;

  const allDays = [...trip.days.map((x) => ({ index: x.index, date: x.date, zone: x.zone, locked: false })), ...trip.lockedDays.map((x) => ({ ...x, locked: true }))];
  const dayCost = d.items.reduce((s, it) => s + (it.cost.total ?? 0) + (it.travel.costTotal ?? 0), 0);
  const unverified = d.items.filter((it) => !it.hoursVerified || it.cost.status === "bilinmiyor").length;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">{trip.answers.days} gün · {trip.answers.people} kişi · {trip.base.recommended ? "Önerilen" : "Konaklama"} bölge: {ZONE_LABEL[trip.base.zone]}</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-pine">İstanbul rotan</h1>
        </div>
        {trip.unlocked && (
          <div className="flex gap-2 no-print">
            <Link className="btn btn-ghost" href={`/trips/${id}/print`} onClick={() => track("print_opened")}>Yazdır / PDF</Link>
            {trip.calendar && <a className="btn btn-ghost" href={`/api/trips/${id}/calendar`} onClick={() => track("calendar_downloaded")}>Takvime ekle</a>}
          </div>
        )}
      </div>

      {trip.base.recommended && <p className="mt-3 text-sm rounded-xl bg-tint p-3">Konaklama yerini bilmiyordun: rotan en çok {ZONE_LABEL[trip.base.zone]} bölgesinde geçtiği için orada kalmak yolları kısaltır.</p>}

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Günler">
        {allDays.map((x) => (
          <button key={x.index} role="tab" aria-selected={!x.locked && day === x.index}
            onClick={() => { if (x.locked) { document.getElementById("paywall")?.scrollIntoView({ behavior: "smooth" }); track("paywall_viewed", { from: "tab" }); } else { setDay(x.index); setSel(null); } }}
            className={`shrink-0 min-h-12 rounded-xl border-2 px-4 py-2 text-left cursor-pointer transition-colors ${!x.locked && day === x.index ? "border-pine bg-pine text-sage" : x.locked ? "border-dashed border-line bg-white/60" : "border-line bg-white hover:border-moss"}`}>
            <span className="block text-sm font-bold">{x.index + 1}. gün {x.locked ? "· kilitli" : ""}</span>
            <span className={`block text-xs ${!x.locked && day === x.index ? "text-sage/75" : "text-muted"}`}>{ZONE_LABEL[x.zone]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label={`${day + 1}. gün planı`}>
          <h2 className="font-display text-3xl font-bold text-pine">{fmtDate(d.date)}</h2>
          <div className="mt-3 rounded-xl border-l-4 border-moss bg-white p-4 text-sm">
            <p className="font-semibold">Gerçeklik kontrolü</p>
            <ul className="mt-1 space-y-1">
              <li>{d.items.filter((i) => i.hoursVerified).length}/{d.items.length} durağın açılış saati resmî kaynaktan kontrol edildi ve plan bu saatlere göre kuruldu.</li>
              {unverified > 0 && <li className="text-signal-ink">{unverified} durakta saat ya da ücret doğrulanmadı; gitmeden kontrol et.</li>}
              <li>Yürüme: {d.walkedKm} km (kuş uçuşu × 1,3 tahmini).</li>
              {d.warnings.map((w) => <li key={w} className="text-signal-ink">{w}</li>)}
            </ul>
          </div>

          <ol className="mt-4 space-y-3">
            {d.items.map((it, i) => (
              <li key={i} id={`stop-${i}`} onClick={() => setSel(i)}>
                {it.travel.minutes > 0 && (
                  <p className="text-sm text-muted mb-2 pl-[5.5rem] flex flex-wrap items-center gap-x-1.5">
                    <span aria-hidden className="inline-block h-4 border-l-2 border-dotted border-moss mr-1" />
                    {MODE[it.travel.mode]} ~{it.travel.minutes} dk · {it.travel.km} km
                    {it.travel.mode !== "walk" && (it.travel.costTotal != null ? ` · ${it.travel.costTotal} TL` : " · ücret bilinmiyor")}
                    <span className="tag tag-est">tahmin</span>
                  </p>
                )}
                {/* Ferry-ticket card: time stub | perforation | details */}
                <div className={`ticket ticket-notch grid grid-cols-[5.5rem_minmax(0,1fr)] transition-shadow ${sel === i ? "ring-2 ring-pine" : ""}`}>
                  <div className="p-3 pr-2 text-center">
                    <span className="mx-auto grid size-7 place-items-center rounded-full text-white text-sm font-bold" style={{ background: DAY_COLORS[day % 5] }}>{i + 1}</span>
                    <span className="mt-1 block font-display text-[1.7rem] font-bold leading-none tnum text-pine">{it.start}</span>
                    <span className="block text-xs text-muted tnum mt-0.5">{it.end}</span>
                  </div>
                  <div className="ticket-perf p-4 min-w-0">
                    <p className="text-xs font-semibold text-muted">{it.kind === "meal" ? "Yemek" : it.kind === "evening" ? "Akşam" : "Ziyaret"}</p>
                    <Link href={`/places/${it.placeId}`} className="font-display text-xl font-bold leading-tight hover:underline">{it.name}</Link>
                    <p className="text-sm text-ink/80 mt-1">{it.reason}</p>
                    <p className="text-sm mt-2">
                      {it.cost.total == null ? "Ücret bilinmiyor" : it.cost.total === 0 ? "Ücretsiz" : `${it.cost.total.toLocaleString("tr-TR")} TL toplam`}
                      {" "}<span className={`tag ${it.cost.status === "dogrulandi" ? "tag-ok" : it.cost.status === "tahmin" ? "tag-est" : "tag-unk"}`}>{STATUS_LABEL[it.cost.status]}</span>
                      {it.cost.savingsTotal > 0 && <span className="tag tag-ok ml-1">{it.cost.savingsTotal} TL tasarruf</span>}
                    </p>
                    {it.cost.note && <p className="text-xs text-muted mt-1">{it.cost.note}</p>}
                    {it.flags.map((f) => <p key={f} className="text-xs text-signal-ink mt-1">{f}</p>)}
                    <a className="btn btn-ghost !min-h-11 !px-4 !text-sm mt-3" href={directionsUrl(it.lat, it.lng)} target="_blank" rel="noopener noreferrer"
                      onClick={(e) => { e.stopPropagation(); track("external_navigation_launched", { app: "google", place: it.placeId }); }}>Yol tarifi al</a>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted">Bu günün toplamı: <span className="font-semibold text-ink tnum">{Math.round(dayCost).toLocaleString("tr-TR")} TL</span> (yemek tahmini dahil)</p>
        </section>

        <div className="order-first md:order-none md:sticky md:top-20 md:self-start">
          <TripMap pins={pins} base={trip.base} onSelect={onSelect} />
        </div>
      </div>

      {trip.unlocked && trip.totals && (
        <section className="mt-10 ticket p-5">
          <h2 className="font-display text-2xl font-bold">Bütçe</h2>
          <dl className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 tnum">
            <div><dt className="text-sm text-muted">Bütçen</dt><dd className="font-display text-2xl">{trip.totals.budgetTRY.toLocaleString("tr-TR")} TL</dd></div>
            <div><dt className="text-sm text-muted">Doğrulanmış girişler</dt><dd className="font-display text-2xl">{trip.totals.verifiedTRY.toLocaleString("tr-TR")} TL</dd></div>
            <div><dt className="text-sm text-muted">Yemek (tahmin)</dt><dd className="font-display text-2xl">{trip.totals.estimatedTRY.toLocaleString("tr-TR")} TL</dd></div>
            <div><dt className="text-sm text-muted">Ulaşım (tahmin)</dt><dd className="font-display text-2xl">{trip.totals.transportTRY.toLocaleString("tr-TR")} TL</dd></div>
          </dl>
          <p className="mt-3 text-sm">
            {trip.totals.overBudget ? <span className="text-signal-ink font-semibold">Tahmini harcama bütçeni aşıyor. </span>
              : trip.totals.unknownCount > 0 ? <span className="font-semibold">Bilinen kalemler bütçen içinde; ücreti bilinmeyenler eklenince aşabilir. </span>
              : <span className="font-semibold">Bütçen içinde. </span>}
            {trip.totals.savingsTRY > 0 && `Öğrenci indirimi ve Müzekart ile ${trip.totals.savingsTRY.toLocaleString("tr-TR")} TL tasarruf. `}
            {trip.totals.unknownCount > 0 && `${trip.totals.unknownCount} kalemin ücreti bilinmiyor ve toplama eklenmedi.`}
          </p>
        </section>
      )}
      {(trip.adjustments.length > 0 || trip.museumCardNote) && (
        <section className="mt-6 rounded-2xl bg-tint p-5 text-sm space-y-1">
          <h2 className="font-display text-xl font-bold">Planda yaptığımız değişiklikler</h2>
          {trip.adjustments.map((a) => <p key={a}>{a}</p>)}
          {trip.museumCardNote && <p>{trip.museumCardNote}</p>}
        </section>
      )}

      {!trip.unlocked && (
        <section id="paywall" className="mt-10 scroll-mt-20 rounded-2xl bg-pine text-sage p-6 md:p-8" ref={(el) => {
          if (!el) return;
          const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { track("paywall_viewed", { from: "scroll" }); io.disconnect(); } }, { threshold: 0.15 });
          io.observe(el);
          return () => io.disconnect();
        }}>
          <h2 className="font-display text-4xl font-bold">{trip.lockedDays.length ? `Kalan ${trip.lockedDays.length} günü aç` : "Tam planı aç"}</h2>
          <p className="mt-2 text-sage/85 max-w-2xl">
            {trip.lockedDays.map((x) => `${x.index + 1}. gün ${ZONE_LABEL[x.zone]} (${x.stops} durak)`).join(", ")} hazır. Ödeme yapmasan da ilk gün, Keşfet ve yol tarifleri ücretsiz kalır.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {Object.entries(PACKAGES).map(([pid, p]) => (
              <div key={pid} className="ticket text-ink p-5 flex flex-col border-t-[6px] border-t-sun">
                <p className="font-display text-2xl font-bold">{p.name}</p>
                <ul className="mt-2 text-sm space-y-1 list-disc pl-5 flex-1">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                <p className="mt-4 font-display text-5xl font-bold tnum text-pine border-t-2 border-dashed border-line pt-3">{p.priceTRY} TL</p>
                <p className="text-xs text-muted">Toplam tutar. Tek seferlik ödeme; abonelik ve otomatik yenileme yok.</p>
                <button className="btn btn-accent mt-3" disabled={!!paying} onClick={() => buy(pid)}>
                  {paying === pid ? "Ödeme sayfası açılıyor" : `${p.priceTRY} TL öde ve aç`}
                </button>
              </div>
            ))}
          </div>
          {payErr && <p role="alert" className="mt-4 font-semibold text-[#ffb4a3]">{payErr}</p>}
          <p className="mt-4 text-xs text-sage/70">Ödeme iyzico test ortamında (sandbox) alınır, gerçek para çekilmez. Test kartı: iyzico dokümanındaki sandbox kartları.</p>
        </section>
      )}
    </div>
  );
}
