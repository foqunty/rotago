import Link from "next/link";
import { notFound } from "next/navigation";
import { snapshotPlace } from "@/lib/providers/overpass";
import { category, safeWebsite } from "@/lib/taxonomy";
import { hoursText } from "@/lib/local-share";
import { pick, type Lang } from "@/lib/lang";
import { SaveButton } from "@/components/SaveButton";
import { DirectionsLinks } from "@/components/DirectionsLinks";

/** A place outside the İstanbul catalogue (a province's weekly snapshot): what we know, honestly marked, and what to do next. */
export function SnapshotPlace({ id, lang }: { id: string; lang: Lang }) {
  const hit = snapshotPlace(id);
  if (!hit) notFound();
  const { place: p, city } = hit;
  const t = pick(lang);
  const cats = [...new Set(p.categories ?? [p.category])].map((k) => category(k)).filter((c) => !!c);
  const site = p.official?.source ?? safeWebsite(p.website);
  return (
    <article className="mx-auto max-w-3xl px-5 pt-8">
      <p className="text-sm font-semibold text-muted"><Link className="underline" href={`/explore?il=${encodeURIComponent(city)}`}>{t(`Keşfet: ${city}`, `Explore: ${city}`)}</Link> · {cats.map((c) => t(c.tr, c.en)).join(", ")}</p>
      <h1 className="font-display text-4xl font-bold text-pine mt-1">{p.name}</h1>
      {p.address && <p className="mt-2 text-muted">{p.address}</p>}
      <div className="ticket mt-6 p-5 space-y-3">
        <p><span className="font-semibold">{t("Saat", "Hours")}: </span>{p.official
          ? <><span className="tag tag-ok">{t("Resmî saat", "Official hours")}</span> {hoursText(p.openingHours ?? "", lang)}{p.official.boxOffice ? t(` · son giriş ${p.official.boxOffice}`, ` · last entry ${p.official.boxOffice}`) : ""}</>
          : p.openingHours ? <>{hoursText(p.openingHours, lang)} <span className="tag tag-unk">{t("doğrulanmadı, gitmeden kontrol et", "unverified, check before you go")}</span></>
          : <span className="tag tag-unk">{t("Bilinmiyor", "Unknown")}</span>}</p>
        <p><span className="font-semibold">{t("Giriş ücreti", "Entry fee")}: </span>{p.official?.free
          ? <><span className="tag tag-ok">{t("Resmî", "Official")}</span> {t("Ücretsiz", "Free")}</>
          : p.official?.priceEUR != null
            ? <><span className="tag tag-ok">{t("Resmî", "Official")}</span> {t(`Yabancı ziyaretçi ${p.official.priceEUR} €; T.C. vatandaşı fiyatı bilinmiyor`, `Foreign visitors €${p.official.priceEUR}; Turkish citizen price unknown`)}{p.official.museumCard ? t(" · Müzekart geçerli", " · Müzekart valid") : ""}</>
            : <span className="tag tag-unk">{t("Bilinmiyor", "Unknown")}</span>}</p>
        {p.phone && <p><span className="font-semibold">{t("Telefon", "Phone")}: </span><a className="underline" href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>{p.phone}</a></p>}
        {site && <p><a className="underline inline-flex min-h-11 items-center" href={site} target="_blank" rel="noopener noreferrer nofollow">{p.official ? t("Bakanlık sayfası", "Ministry page") : t("Web sitesi", "Website")}</a></p>}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <SaveButton id={p.id} card={{ name: p.name, district: city, lat: p.lat, lng: p.lng }} />
        <DirectionsLinks lat={p.lat} lng={p.lng} name={p.name} placeId={p.id} />
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link className="btn btn-primary" href={`/onboarding?city=${encodeURIComponent(city)}`}>{t(`${city} için rotanı planla`, `Plan your trip to ${city}`)}</Link>
        <Link className="btn btn-ghost" href={`/local?intent=today&city=${encodeURIComponent(city)}`}>{t("Bugün ne yapsak?", "What shall we do today?")}</Link>
      </div>
    </article>
  );
}
