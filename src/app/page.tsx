import { getLang } from "@/lib/lang-server";
import { locale, pick } from "@/lib/lang";
import Link from "next/link";
import { getFares, getPlaces } from "@/lib/data";
import { addDays, generatePlan } from "@/lib/engine";
import { PACKAGES, PRICE_TIERS } from "@/lib/packages";
import type { Answers } from "@/lib/types";
import { Track } from "@/components/Track";
import TripMap from "@/components/TripMap";
import Image from "next/image";
import { photo } from "@/lib/photos";
import { ZONES } from "@/lib/types";
import { zoneLabel } from "@/lib/lang";
import { PROVINCES } from "@/lib/provinces";

// The hero timetable is a real engine run for a fixed sample traveller.
function nextSaturday() {
  const d = new Date();
  const iso = d.toISOString().slice(0, 10);
  return addDays(iso, (6 - d.getUTCDay() + 7) % 7 || 7);
}
const sample: Omit<Answers, "startDate"> = {
  days: 1, people: 2, group: "friends", budgetTRY: 3000, stay: "tarihi-yarimada", transport: "public", visitor: "local",
  student: true, museumCard: false, interests: ["tarih", "yemek", "manzara"], foodLevel: 1, vegetarian: false, evening: true,
  walking: "medium", startTime: "09:00", pace: "normal", mustSee: [],
};

export default async function Home() {
  const lang = await getLang(); // reading the language cookie also keeps "next Saturday" fresh (dynamic page)
  const t = pick(lang);
  const places = getPlaces();
  const date = nextSaturday();
  const plan = generatePlan(places, { ...sample, startDate: date }, getFares());
  const day = plan.days[0];
  const pins = day.items.map((it, i) => ({ lat: it.lat, lng: it.lng, label: it.name, n: i + 1, color: "#1F3D2B", time: it.start }));
  const counts = {
    total: places.length,
    hours: places.filter((p) => p.hours).length,
    // Free public spaces (street, park, bazaar) cite OSM, not an official fee page: count them apart.
    price: places.filter((p) => p.price && !p.price.source.includes("openstreetmap")).length,
    open: places.filter((p) => p.price?.source.includes("openstreetmap")).length,
  };

  return (
    <>
      <Track name="landing_viewed" />
      {/* One grid cell for map and card: the section grows with the card, so a tall card never covers the next section. */}
      <section className="relative border-b border-line md:grid">
        <div className="h-[300px] md:h-auto md:min-h-[640px] md:[grid-area:1/1] bg-tint">
          <TripMap hero pins={pins} />
        </div>
        <div className="mx-auto w-full max-w-6xl px-5 pb-10 md:py-12 md:[grid-area:1/1] md:self-start md:pointer-events-none">
          <div className="relative z-10 -mt-12 md:mt-0 md:max-w-[460px] md:pointer-events-auto rounded-2xl bg-white border border-line p-6 md:p-8 shadow-[0_10px_40px_rgba(22,35,26,.14)]">
            <h1 className="font-display text-[2.6rem] leading-[1] md:text-[3.4rem] font-bold tracking-tight text-pine">
              {t("10 adım.", "10 steps.")}<br />{t("Hazır bir İstanbul rotası.", "A ready Istanbul plan.")}
            </h1>
            <p className="mt-4 text-ink/80">
              {t("Nerede kalacağını, ne yiyeceğini, nasıl gideceğini ve neler yapacağını birlikte planla. Rotan saatleri ve bütçesiyle hazır olsun.", "Plan where to stay, what to eat, how to get around and what to do. Your plan comes with times and a budget.")}
            </p>
            <label htmlFor="hero-q" className="mt-5 block text-sm font-semibold">{t("Yer ya da semt ara", "Search a place or district")}</label>
            <form action="/explore" role="search" className="mt-1 flex items-center gap-2 rounded-full bg-white border-2 border-field focus-within:border-pine focus-within:ring-2 focus-within:ring-pine focus-within:ring-offset-2 p-1 pl-5">
              
              <input id="hero-q" name="q" type="search" placeholder={t("Yer, semt ya da tür", "Place, district or kind")}
                className="min-w-0 flex-1 bg-transparent text-ink h-11 !border-0 focus:outline-none" />
              <button className="btn btn-ghost !min-h-11 !px-5 shrink-0">{t("Ara", "Search")}</button>
            </form>
            <Link href="/onboarding" className="btn btn-accent w-full mt-3">{t("Seyahat planlıyorum", "I’m planning a trip")}</Link>
            {/* Plain GET form: the chosen button sends its intent, the select sends the city; works without JS. */}
            <form action="/local" className="mt-5 pt-5 border-t border-line">
              <label htmlFor="hero-city" className="text-sm font-semibold">{t("Şehrinde ne yapmak istersin?", "What do you want to do in your city?")}</label>
              <select id="hero-city" name="city" defaultValue="İstanbul" className="mt-1 h-11 w-full rounded-xl border-2 border-field bg-white px-3">
                {[...PROVINCES].sort((a, b) => a.localeCompare(b, "tr")).map((c) => <option key={c}>{c}</option>)}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {([["today", "Bugün ne yapsak?", "What to do today?"], ["food", "Yemek & kahve", "Food & coffee"], ["fun", "Eğlence & etkinlik", "Fun & events"],
                  ["stay", "Konaklama", "Places to stay"], ["surprise", "Bana sürpriz yap", "Surprise me"]] as const).map(([v, tr, en]) => (
                  <button key={v} name="intent" value={v} className={`btn btn-ghost !min-h-11 !px-3 text-sm ${v === "surprise" ? "col-span-2" : ""}`}>{t(tr, en)}</button>
                ))}
              </div>
            </form>
            <p className="mt-3 text-sm text-muted">{t(`Üyelik yok. İlk gün ücretsiz; 5 güne kadar tam plan tek seferlik ${PACKAGES.tam.priceTRY} TL.`, `No sign-up. Day one is free; the full plan for up to 5 days is a one-off ${PACKAGES.tam.priceTRY} TL.`)}</p>
            <p className="mt-4 pt-4 border-t border-line text-xs text-muted">
              {t(`Haritada: ${new Date(date + "T12:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "long" })} cumartesi, iki öğrenci için RotaGo'nun çıkardığı gerçek bir gün. Kesikli çizgi yalnızca sırayı gösterir.`, `On the map: a real day RotaGo planned for two students on Saturday ${new Date(date + "T12:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "long" })}. The dashed line only shows the order.`)}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-16">
        <h2 className="font-display text-4xl font-bold text-pine">{t("Hangi semtten başlayalım?", "Where should we start?")}</h2>
        <ul className="mt-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
          {ZONES.map((z) => {
            const ph = photo(`zone-${z}`);
            const n = places.filter((p) => p.zone === z).length;
            return (
              <li key={z}>
                <Link href={`/explore?zone=${z}`} className="group block">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-tint">
                    {ph && <Image src={ph.src} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />}
                  </span>
                  <span className="mt-2 block font-display text-xl font-bold text-pine leading-tight group-hover:underline underline-offset-4">{zoneLabel(lang, z)}</span>
                  <span className="text-sm text-muted">{t(`${n} yer`, `${n} places`)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-20 grid gap-10 md:grid-cols-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-pine">{t("Kaynağı olan bilgi", "Information with sources")}</h2>
          <p className="mt-2 text-ink/80">{t(`Katalogdaki ${counts.total} yerin ${counts.hours} tanesinin açılış saati, ${counts.price} tanesinin giriş ücreti resmî sayfadan kontrol edildi; ${counts.open} tanesi bilet gerektirmeyen, herkese açık alan. Her bilginin yanında kaynak linki ve tarih var.`, `Of the ${counts.total} places in the catalogue, ${counts.hours} have opening hours and ${counts.price} have ticket prices checked on an official page; ${counts.open} are public spaces with no ticket. Every fact shows its source link and date.`)}</p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-pine">{t("Cevapların planı değiştirir", "Your answers shape the plan")}</h2>
          <p className="mt-2 text-ink/80">{t("Öğrenci misin, Müzekart’ın var mı, ne kadar yürürsün, nerede kalıyorsun: her cevap durakları, saatleri ya da fiyatı değiştirir.", "Student or not, Müzekart or not, how far you walk, where you stay: every answer changes the stops, the times or the price.")}</p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-pine">{t("Önce gör, sonra karar ver", "See it first, then decide")}</h2>
          <p className="mt-2 text-ink/80">{t("İlk günün tamamı ücretsiz. Beğenirsen kalan günleri tek seferlik ödemeyle açarsın. Abonelik yok, otomatik yenileme yok.", "Day one is completely free. If you like it, unlock the remaining days with a one-off payment. No subscription, no auto-renewal.")}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-20">
        <h2 className="font-display text-4xl font-bold text-pine">{t("Fiyatlar", "Pricing")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="ticket p-6">
            <p className="font-display text-2xl font-bold">{t("Ücretsiz", "Free")}</p>
            <p className="font-display text-5xl font-bold mt-2 tnum text-pine">0 TL</p>
            <ul className="mt-4 space-y-1.5 text-sm text-ink/85 list-disc pl-5">
              <li>{t("Keşfet, mekân detayları, yol tarifi", "Explore, place details, directions")}</li><li>{t("Kaydetme ve not", "Saving and notes")}</li><li>{t("Planın ilk günü, saatleri ve maliyetiyle", "Day one of your plan, with times and costs")}</li>
            </ul>
          </div>
          {Object.entries(PACKAGES).map(([id, p]) => (
            <div key={id} className="ticket p-6 border-t-[6px] border-t-sun">
              <p className="font-display text-2xl font-bold">{t(p.name, p.nameEn)}</p>
              <p className="font-display text-5xl font-bold mt-2 tnum text-pine">{p.priceTRY} TL</p>
              <p className="text-sm text-muted">{t(`Plandaki dolu gün sayısına göre: 5 güne kadar. 6–10 gün ${p.priceTRY + PRICE_TIERS[1].addTRY} TL, 11–14 gün ${p.priceTRY + PRICE_TIERS[2].addTRY} TL. Tek seferlik ödeme, abonelik değil.`, `By days with stops in your plan: up to 5 days. 6–10 days ${p.priceTRY + PRICE_TIERS[1].addTRY} TL, 11–14 days ${p.priceTRY + PRICE_TIERS[2].addTRY} TL. One-off payment, not a subscription.`)}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-ink/85 list-disc pl-5">{(lang === "en" ? p.featuresEn : p.features).map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 mt-20">
        <h2 className="font-display text-4xl font-bold text-pine">{t("Sık sorulanlar", "FAQ")}</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {[
            [t("Şu an hangi şehirler var?", "Which cities are available?"), t("Saatli ve fiyatlı gezi planı şimdilik yalnızca İstanbul için; o verileri resmî kaynaklardan tek tek doğruluyoruz. “Bugün” bölümünde 81 ilin her birinde yemek, eğlence ve konaklama arayabilirsin; yerler OpenStreetMap’ten gelir, bazı illerde az sonuç çıkabilir, saat ve fiyatı gitmeden kontrol et.", "The timed, priced trip plan is Istanbul-only for now; we check that data one official source at a time. In “Today” you can search food, fun and places to stay in any of the 81 provinces; places come from OpenStreetMap, some provinces have few results, so check hours and prices before you go.")],
            [t("Fiyatlar güncel mi?", "Are prices up to date?"), t("Her giriş ücretinin yanında kaynağı ve kontrol tarihi yazar. Yemek tutarları menü fiyatı değil, fiyat seviyesine göre tahmindir ve öyle işaretlenir.", "Every ticket price shows its source and check date. Meal amounts are estimates by price level, not menu prices, and are marked as such.")],
            [t("Ödeme gerçek mi?", "Is the payment real?"), t("Şu an iyzico test ortamı (sandbox) kullanılıyor; gerçek kart ve gerçek para yok.", "It currently uses the iyzico test environment (sandbox): no real card, no real money.")],
            [t("Verimi nasıl silerim?", "How do I delete my data?"), t("KVKK sayfasındaki “Verimi sil” düğmesi bu tarayıcıyla oluşturduğun bütün planları siler.", "The “Delete my data” button on the privacy page deletes every plan created in this browser.")],
          ].map(([q, a]) => (
            <details key={q} className="py-4 group">
              <summary className="cursor-pointer font-semibold list-none flex justify-between gap-4 min-h-11 items-center">{q}<span aria-hidden className="text-moss text-xl leading-none group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-2 text-ink/80">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
