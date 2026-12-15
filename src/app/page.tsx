import { getLang } from "@/lib/lang-server";
import { locale, pick } from "@/lib/lang";
import Link from "next/link";
import { getFares, getPlaces } from "@/lib/data";
import { addDays, generatePlan } from "@/lib/engine";
import { PACKAGES } from "@/lib/packages";
import type { Answers } from "@/lib/types";
import { Track } from "@/components/Track";
import Image from "next/image";
import { photo } from "@/lib/photos";
import { ZONES } from "@/lib/types";
import { zoneLabel } from "@/lib/lang";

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
  const counts = {
    total: places.length,
    hours: places.filter((p) => p.hours).length,
    price: places.filter((p) => p.price).length,
  };

  return (
    <>
      <Track name="landing_viewed" />
      <section className="bg-pine text-sage">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-14 md:pt-16 md:pb-20 grid gap-10 md:grid-cols-[1fr_1.05fr] items-center">
          <div>
            <h1 className="font-display text-[3.2rem] leading-[0.95] md:text-[5.5rem] font-bold tracking-tight">
              {t("İstanbul,", "Istanbul,")}<br />{t("saat saat.", "hour by hour.")}
            </h1>
            <p className="mt-6 text-lg max-w-xl text-sage/85">
              {t("Nerede kalacağını, ne yiyeceğini, nasıl gideceğini ve neler yapacağını birlikte planla. 18 soruya cevap ver, İstanbul rotan saatleri ve bütçesiyle hazır olsun.", "Plan where to stay, what to eat, how to get around and what to do. Answer 18 questions and get your Istanbul itinerary with times and a budget.")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/onboarding" className="btn btn-accent px-7">{t("Rotanı oluştur", "Plan my trip")}</Link>
              <Link href="/explore" className="btn border-2 border-sage/60 text-sage hover:bg-sage/10 px-7">{t("İstanbul’u keşfet", "Explore Istanbul")}</Link>
            </div>
            <form action="/explore" role="search" className="mt-6 flex items-center gap-2 max-w-md rounded-full bg-white p-1.5 pl-5 shadow-[0_12px_32px_-12px_rgba(0,0,0,.5)]">
              <label htmlFor="hero-q" className="sr-only">{t("Yer ya da semt ara", "Search a place or district")}</label>
              <input id="hero-q" name="q" type="search" placeholder={t("Galata, müze, Kadıköy…", "Galata, museum, Kadıköy…")}
                className="min-w-0 flex-1 bg-transparent text-ink placeholder:text-muted h-11 !border-0 focus:outline-none" />
              <button className="btn btn-accent !min-h-11 !px-5 shrink-0">{t("Ara", "Search")}</button>
            </form>
            <p className="mt-4 text-sm text-sage/75">{t(`Üyelik yok. İlk gün ücretsiz, tam plan tek seferlik ${PACKAGES.tam.priceTRY} TL.`, `No sign-up. Day one is free; the full plan is a one-off ${PACKAGES.tam.priceTRY} TL.`)}</p>
          </div>

          {/* Signature: a dock departure board, filled by the real engine */}
          <figure className="rounded-2xl bg-[#142a1e] ring-1 ring-sage/10 p-4 md:p-6 shadow-[0_24px_48px_-28px_rgba(0,0,0,.7)]">
            <figcaption className="flex items-baseline justify-between gap-3 pb-3">
              <span className="font-display text-2xl font-semibold">{t("Bir cumartesi, iki öğrenci", "A Saturday, two students")}</span>
              <span className="text-sm text-sage/70 tnum">{new Date(date + "T12:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "long" })}</span>
            </figcaption>
            <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 text-xs text-sage/60 border-y border-sage/15 py-1.5">
              <span>{t("Saat", "Time")}</span><span>{t("Durak ve ulaşım", "Stop and transport")}</span>
            </div>
            <ol>
              {day.items.map((it, i) => (
                <li key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 py-2.5 border-b border-sage/10 last:border-0">
                  <span className="board-time text-[1.7rem] leading-none pt-0.5">{it.start}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold leading-tight">{it.name}</span>
                    <span className="block text-sm text-sage/70 mt-0.5">
                      {it.travel.minutes > 0 ? `${it.travel.mode === "walk" ? t("Yürüyerek", "Walk") : it.travel.mode === "public" ? t("Toplu taşıma", "Public transport") : t("Taksi", "Taxi")} ${it.travel.minutes} ${t("dk", "min")} · ` : ""}
                      {it.cost.total == null ? t("Ücret bilinmiyor", "Price unknown") : it.cost.total === 0 ? t("Ücretsiz", "Free") : `${it.cost.total} TL${it.cost.status === "tahmin" ? t(" (tahmin)", " (estimate)") : ""}`}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-sage/65">{t("Bu tablo uygulamanın kendi motoruyla, öğrenci indirimi açık bir örnek için hesaplandı.", "This board was computed by the app’s own engine for a sample with student discounts on.")}</p>
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-16">
        <h2 className="font-display text-4xl font-bold text-pine">{t("Semt semt İstanbul", "Istanbul by district")}</h2>
        <ul className="mt-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
          {ZONES.map((z) => {
            const ph = photo(`zone-${z}`);
            const n = places.filter((p) => p.zone === z).length;
            return (
              <li key={z}>
                <Link href={`/explore?zone=${z}`} className="group block">
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-tint">
                    {ph && <Image src={ph.src} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-105" />}
                  </span>
                  <span className="mt-2 block font-display text-xl font-bold text-pine leading-tight">{zoneLabel(lang, z)}</span>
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
          <p className="mt-2 text-ink/80">{t(`Katalogdaki ${counts.total} yerin ${counts.hours} tanesinin açılış saati, ${counts.price} tanesinin giriş ücreti resmî sayfadan kontrol edildi. Her bilginin yanında kaynak linki ve tarih var.`, `Of the ${counts.total} places in the catalogue, ${counts.hours} have opening hours and ${counts.price} have ticket prices checked on an official page. Every fact shows its source link and date.`)}</p>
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
              <p className="text-sm text-muted">{t("Tek seferlik ödeme, abonelik değil", "One-off payment, not a subscription")}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-ink/85 list-disc pl-5">{(lang === "en" ? p.featuresEn : p.features).map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 mt-20">
        <h2 className="font-display text-4xl font-bold text-pine">{t("Sık sorulanlar", "FAQ")}</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {[
            [t("Şu an hangi şehirler var?", "Which cities are available?"), t("Yalnızca İstanbul. Diğer şehirleri doğrulanmış veri olmadan açmıyoruz.", "Only Istanbul. We don’t add other cities without verified data.")],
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
