import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
import { isSandbox } from "@/lib/iyzico";
import { getPlaces } from "@/lib/data";
import { PACKAGES, PRICE_TIERS } from "@/lib/packages";
import { Track } from "@/components/Track";
import TurkeyMap from "@/components/TurkeyMap";
import { provinceCenters } from "@/lib/province-search";
import Image from "next/image";
import { photo } from "@/lib/photos";
import { ZONES } from "@/lib/types";
import { zoneLabel } from "@/lib/lang";
import { PROVINCES } from "@/lib/provinces";

export default async function Home() {
  const lang = await getLang(); // reading the language cookie also keeps "next Saturday" fresh (dynamic page)
  const t = pick(lang);
  const places = getPlaces();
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
          <TurkeyMap provinces={provinceCenters(places)} />
        </div>
        <div className="mx-auto w-full max-w-6xl px-5 pb-10 md:py-12 md:[grid-area:1/1] md:self-start md:pointer-events-none">
          <div className="relative z-10 -mt-12 md:mt-0 md:max-w-[460px] md:pointer-events-auto rounded-2xl bg-white border border-line p-6 md:p-8 shadow-[0_10px_40px_rgba(22,35,26,.14)]">
            <h1 className="font-display text-[2.6rem] leading-[1] md:text-[3.4rem] font-bold tracking-tight text-pine">
              {t("10 adım.", "10 steps.")}<br />{t("81 ilde hazır bir rota.", "A ready plan for any of Türkiye’s 81 provinces.")}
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
              <button formAction="/onboarding" className="btn btn-primary w-full mt-3">{t("Bu ilde rotanı planla", "Plan your trip in this province")}</button>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {([["today", "Bugün ne yapsak?", "What to do today?"], ["food", "Yemek & kahve", "Food & coffee"], ["fun", "Eğlence & etkinlik", "Fun & events"],
                  ["stay", "Konaklama", "Places to stay"], ["surprise", "Bana sürpriz yap", "Surprise me"]] as const).map(([v, tr, en]) => (
                  <button key={v} name="intent" value={v} className={`btn btn-ghost !min-h-11 !px-3 text-sm ${v === "surprise" ? "col-span-2" : ""}`}>{t(tr, en)}</button>
                ))}
              </div>
            </form>
            <p className="mt-3 text-sm text-muted">{t(`Üyelik yok. İlk gün ücretsiz; 5 güne kadar tam plan tek seferlik ${PACKAGES.tam.priceTRY} TL.`, `No sign-up. Day one is free; the full plan for up to 5 days is a one-off ${PACKAGES.tam.priceTRY} TL.`)}</p>
            <p className="mt-4 pt-4 border-t border-line text-xs text-muted">
              {t("Haritada: rota oluşturabileceğin 81 il. Her nokta, o ildeki kayıtlı yerlerin ortası.", "On the map: the 81 provinces you can plan a trip in. Each dot is the middle of the places listed for it.")}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-16">
        <h2 className="font-display text-4xl font-bold text-pine">{t("İstanbul’da hangi semtten başlayalım?", "Where in İstanbul should we start?")}</h2>
        <p className="mt-2 text-muted">{t("Başka bir ildesin?", "Somewhere else?")} <Link href="/explore" className="font-semibold text-pine underline">{t("81 ili Keşfet’te gör", "See all 81 provinces in Explore")}</Link></p>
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
          <p className="mt-2 text-ink/80">{t("Ne kadar yürürsün, ne seversin, akşam gezer misin: her cevap durakları ve saatleri değiştirir. İstanbul planlarında öğrenci, Müzekart ve kalacağın semt fiyatı ve rotayı da değiştirir.", "How far you walk, what you like, whether you go out at night: every answer changes the stops and the times. In İstanbul plans, student status, Müzekart and where you stay also change the price and the route.")}</p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-pine">{t("Önce gör, sonra karar ver", "See it first, then decide")}</h2>
          <p className="mt-2 text-ink/80">{t("İlk günün tamamı ücretsiz. Beğenirsen kalan günleri tek seferlik ödemeyle açarsın. Abonelik yok, otomatik yenileme yok" + (isSandbox() ? "." : "; ödemeden sonraki 14 gün içinde planının sayfasından iade isteyebilirsin."), "Day one is completely free. If you like it, unlock the remaining days with a one-off payment. No subscription, no auto-renewal" + (isSandbox() ? "." : "; within 14 days of paying you can ask for a refund on your plan’s page."))}</p>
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
            <div key={id} className="ticket p-6 border-t-[6px] border-t-pine">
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
            [t("Şu an hangi şehirler var?", "Which cities are available?"), t("81 ilin hepsinde gezi planı oluşturabilirsin. İstanbul planlarında resmî kaynaktan doğrulanabilen açılış saatleri ve giriş ücretleri kaynağıyla gösterilir, doğrulanamayanlar işaretlenir. Diğer illerde Kültür ve Turizm Bakanlığı sayfasında saati olan müzeler “Resmî saat” diye işaretlenir, gerisinin saat ve ücretleri doğrulanmamıştır ve öyle işaretlenir. Gitmeden kontrol et.", "You can plan a trip in all 81 provinces. Istanbul plans show the opening hours and tickets we could check against an official source, with that source, and mark the rest. Elsewhere, museums with hours on the Ministry of Culture and Tourism site are marked “Official hours”, and the rest’s hours and prices are not verified and are marked as such. Check before you go.")],
            [t("Fiyatlar güncel mi?", "Are prices up to date?"), t("Doğrulanmış her giriş ücretinin kaynağı ve kontrol tarihi yerin sayfasında yazar; doğrulanamayanlar “Bilinmiyor” diye işaretlenir. Yemek tutarları menü fiyatı değil, fiyat seviyesine göre tahmindir ve öyle işaretlenir.", "Every verified ticket price shows its source and check date on the place’s page; unverified ones are marked “Unknown”. Meal amounts are estimates by price level, not menu prices, and are marked as such.")],
            [t("Ödeme gerçek mi?", "Is the payment real?"), (isSandbox() ? t("Şu an iyzico test ortamı (sandbox) kullanılıyor; gerçek kart ve gerçek para yok.", "It currently uses the iyzico test environment (sandbox): no real card, no real money.") : t("Ödeme iyzico’nun ödeme sayfasında alınır; kart bilgin bize gelmez.", "Payment is taken on iyzico’s payment page; your card details never reach us."))],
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
