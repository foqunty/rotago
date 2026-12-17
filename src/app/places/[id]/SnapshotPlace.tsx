import Link from "next/link";
import { notFound } from "next/navigation";
import { snapshotPlace } from "@/lib/providers/overpass";
import { category, safeWebsite } from "@/lib/taxonomy";
import { hoursText } from "@/lib/local-share";
import { pick, type Lang } from "@/lib/lang";
import { SaveButton } from "@/components/SaveButton";
import { DirectionsLinks } from "@/components/DirectionsLinks";
import { PhotoCredit } from "@/components/PhotoCredit";
import { provincePhoto } from "@/lib/province-photos";

/** A place outside the İstanbul catalogue (a province's weekly snapshot): what we know, honestly marked, and what to do next. */
export function SnapshotPlace({ id, lang }: { id: string; lang: Lang }) {
  const hit = snapshotPlace(id);
  if (!hit) notFound();
  const { place: p, city } = hit;
  const t = pick(lang);
  const cats = [...new Set(p.categories ?? [p.category])].map((k) => category(k)).filter((c) => !!c);
  const site = p.official?.source ?? safeWebsite(p.website);
  const ph = provincePhoto(p.id), name = lang === "en" && p.nameEn ? p.nameEn : p.name;
  return (
    <article className="mx-auto max-w-3xl px-5 pt-8">
      <p className="text-sm font-semibold text-muted"><Link className="underline" href={`/explore?il=${encodeURIComponent(city)}`}>{t(`Keşfet: ${city}`, `Explore: ${city}`)}</Link> · {cats.map((c) => t(c.tr, c.en)).join(", ")}</p>
      <h1 className="font-display text-4xl font-bold text-pine mt-1">{name}</h1>
      {name !== p.name && <p lang="tr" className="mt-1 text-muted">{p.name}</p>}
      {ph && (
        <figure className="mt-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- Wikimedia original, no remotePatterns for next/image */}
          <img src={ph.url} alt={name} loading="lazy" className="aspect-[16/9] w-full rounded-2xl bg-tint object-cover" />
          <figcaption className="mt-1.5 text-xs text-muted"><PhotoCredit p={{ src: ph.url, file: ph.file, page: ph.page, license: ph.license, licenseUrl: ph.licenseUrl ?? "", author: ph.author }} label={t("Fotoğraf", "Photo")} /></figcaption>
        </figure>
      )}
      {p.address && <p className="mt-2 text-muted">{p.address}</p>}
      <div className="ticket mt-6 p-5 space-y-3">
        <p><span className="font-semibold">{t("Saat", "Hours")}: </span>{p.official
          ? <><span className="tag tag-ok">{t("Resmî saat", "Official hours")}</span> {hoursText(p.openingHours ?? "", lang)}{p.official.boxOffice ? t(` · son giriş ${p.official.boxOffice}`, ` · last entry ${p.official.boxOffice}`) : ""}</>
          : p.openingHours ? <>{hoursText(p.openingHours, lang)} <span className="tag tag-unk">{t("doğrulanmadı, gitmeden kontrol et", "unverified, check before you go")}</span></>
          : <span className="tag tag-unk">{t("Bilinmiyor", "Unknown")}</span>}</p>
        <p><span className="font-semibold">{t("Giriş ücreti", "Entry fee")}: </span>{p.official?.free
          ? <><span className="tag tag-ok">{t("Resmî fiyat", "Official price")}</span> {t("Ücretsiz", "Free")}</>
          : p.official && (p.official.priceEUR != null || p.official.priceTRYCitizen != null || p.official.museumCard != null)
            ? <>{/* each value carries its own tag: an unknown citizen price never sits under a green one */}
                {p.official.priceTRYCitizen != null ? <><span className="tag tag-ok">{t("Resmî fiyat", "Official price")}</span> {t(`T.C. vatandaşı ${p.official.priceTRYCitizen} TL`, `Turkish citizens ${p.official.priceTRYCitizen} TL`)}</> : <><span className="tag tag-unk">{t("Bilinmiyor", "Unknown")}</span> {t("T.C. vatandaşı fiyatı", "Turkish citizen price")}</>}
                {p.official.priceEUR != null && <>; <span className="tag tag-ok">{t("Resmî fiyat", "Official price")}</span> {t(`yabancı ziyaretçi ${p.official.priceEUR} €`, `foreign visitors €${p.official.priceEUR}`)}</>}
                {p.official.museumCard != null && <>; <span className="tag tag-ok">{t("Resmî", "Official")}</span> {p.official.museumCard ? t("Müzekart geçerli", "Müzekart valid") : t("Müzekart geçmez", "Müzekart not valid")}</>}</>
            : <span className="tag tag-unk">{t("Bilinmiyor", "Unknown")}</span>}</p>
        {p.phone && <p><span className="font-semibold">{t("Telefon", "Phone")}: </span><a className="underline" href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>{p.phone}</a></p>}
        {site && <p><a className="underline inline-flex min-h-11 items-center" href={site} target="_blank" rel="noopener noreferrer nofollow">{p.official ? t("Bakanlık sayfası", "Ministry page") : t("Web sitesi", "Website")}</a></p>}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <SaveButton id={p.id} card={{ name: p.name, district: city, lat: p.lat, lng: p.lng }} />
        <DirectionsLinks lat={p.lat} lng={p.lng} name={p.name} placeId={p.id} />
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link className="btn btn-ghost" href={`/onboarding?city=${encodeURIComponent(city)}`}>{t(`${city} için rotanı planla`, `Plan your trip to ${city}`)}</Link>
        <Link className="btn btn-ghost" href={`/local?intent=today&city=${encodeURIComponent(city)}`}>{t("Bugün ne yapsak?", "What shall we do today?")}</Link>
      </div>
    </article>
  );
}
