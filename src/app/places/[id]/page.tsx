import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlace, getPlaces } from "@/lib/data";
import { haversineKm, priceVerified } from "@/lib/engine";
import { DAY_KEYS } from "@/lib/types";
import { getLang } from "@/lib/lang-server";
import { categoryLabel, interestLabel, pick, zoneLabel } from "@/lib/lang";
import { SaveButton } from "@/components/SaveButton";
import { DirectionsLinks } from "@/components/DirectionsLinks";
import { Track } from "@/components/Track";
import Image from "next/image";
import { photo } from "@/lib/photos";
import { PhotoCredit } from "@/components/PhotoCredit";
import { placeText } from "@/lib/place-en";
import { SnapshotPlace } from "./SnapshotPlace";
import { snapshotPlace } from "@/lib/providers/overpass";

const DAY_TR: Record<string, string> = { mon: "Pazartesi", tue: "Salı", wed: "Çarşamba", thu: "Perşembe", fri: "Cuma", sat: "Cumartesi", sun: "Pazar" };
const DAY_EN: Record<string, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const ORDER = [...DAY_KEYS.slice(1), DAY_KEYS[0]];

export async function generateMetadata(props: PageProps<"/places/[id]">): Promise<Metadata> {
  const id = (await props.params).id;
  const lang = await getLang(), osm = id.startsWith("osm-") ? snapshotPlace(id)?.place : null;
  const name = osm ? (lang === "en" && osm.nameEn) || osm.name : getPlace(id)?.name;
  return { title: name ?? pick(lang)("Yer bulunamadı", "Place not found") };
}

export default async function PlacePage(props: PageProps<"/places/[id]">) {
  const { id } = await props.params;
  if (id.startsWith("osm-")) return <SnapshotPlace id={id} lang={await getLang()} />;
  const p = getPlace(id);
  if (!p) notFound();
  const nearby = getPlaces().filter((x) => x.id !== p.id).map((x) => ({ x, d: haversineKm(p, x) }))
    .sort((a, b) => a.d - b.d).slice(0, 4);
  const pr = p.price;
  const lang = await getLang();
  const t = pick(lang);
  const unk = t("Bilinmiyor", "Unknown");
  const ph = photo(p.id);

  return (
    <article className="mx-auto max-w-4xl px-5 pt-8">
      <Track name="location_viewed" props={{ place: p.id }} />
      <Link href="/explore?il=İstanbul" className="text-sm font-semibold text-pine underline">{t("Keşfet’e dön", "Back to Explore")}</Link>
      <p className="mt-4 text-sm font-semibold text-muted">{categoryLabel(lang, p.category)}, {p.district}, {zoneLabel(lang, p.zone)}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-pine mt-1 leading-tight">{p.name}</h1>
      {ph && (
        <figure className="mt-5">
          <span className="relative block aspect-[16/9] overflow-hidden rounded-2xl bg-tint">
            <Image src={ph.src} alt={p.name} fill priority sizes="(min-width:896px) 896px, 100vw" className="object-cover" />
          </span>
          <figcaption className="mt-1.5 text-xs text-muted"><PhotoCredit p={ph} label={t("Fotoğraf", "Photo")} /></figcaption>
        </figure>
      )}
      {(() => { const d = placeText(lang, p.id, "description", p.description); return <p lang={d.lang} className="mt-4 text-lg text-ink/85 max-w-2xl">{d.text}</p>; })()}
      <p className="mt-2 text-xs text-muted">{t("Bu açıklama RotaGo tarafından yazıldı.", "Written by RotaGo.")}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <SaveButton id={p.id} />
        <DirectionsLinks lat={p.lat} lng={p.lng} name={p.name} placeId={p.id} />
        {p.website && <a className="btn btn-ghost" href={p.website} target="_blank" rel="noopener noreferrer">{t("Resmî site", "Official site")}</a>}
        {p.phone && <a className="btn btn-ghost" href={`tel:${p.phone.replace(/\s/g, "")}`}>{t("Ara", "Call")}</a>}
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-display text-xl font-bold">{t("Açılış saatleri", "Opening hours")}</h2>
          {p.hours ? (
            <>
              <table className="mt-3 w-full text-sm tnum">
                <tbody>
                  {ORDER.map((d) => {
                    const w = p.hours![d];
                    return (
                      <tr key={d} className="border-b border-line last:border-0">
                        <th scope="row" className="text-left font-medium py-1.5">{lang === "en" ? DAY_EN[d] : DAY_TR[d]}</th>
                        <td className="text-right">{w === null ? t("Kapalı", "Closed") : w ? `${w[0]}–${w[1]}` : unk}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {p.hours.lastEntryMinutesBeforeClose ? <p className="text-sm mt-2">{t(`Son giriş kapanıştan ${p.hours.lastEntryMinutesBeforeClose} dk önce.`, `Last entry ${p.hours.lastEntryMinutesBeforeClose} min before closing.`)}</p> : null}
              {p.hours.closedOn?.length ? <p className="text-sm mt-1">{t("Kapalı günler: ", "Closed on: ")}{p.hours.closedOn.map((c) => { const [k, n] = c.split("-"); return k === "ramazan" ? t(`Ramazan Bayramı ${n}. gün`, `Eid al-Fitr day ${n}`) : k === "kurban" ? t(`Kurban Bayramı ${n}. gün`, `Eid al-Adha day ${n}`) : new Date(`2000-${c}T12:00:00Z`).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { timeZone: "UTC", day: "numeric", month: "long" }); }).join(", ")}.</p> : null}
              {p.hours.season && (() => { const s = placeText(lang, p.id, "season", p.hours.season); return <p lang={s.lang} className="text-sm mt-1">{s.text}</p>; })()}
              <p className="text-xs text-muted mt-3"><span className="tag tag-ok">{t("doğrulandı", "verified")}</span> <a className="underline" href={p.hours.source} target="_blank" rel="noopener noreferrer">{t("Kaynak", "Source")}</a>, {t("kontrol", "checked")}: {p.hours.checkedAt}</p>
            </>
          ) : <p className="mt-2 text-sm"><span className="tag tag-unk">{t("bilinmiyor", "unknown")}</span> {t("Saatleri resmî bir kaynaktan doğrulayamadık. Gitmeden önce kontrol et.", "We couldn’t verify the hours from an official source. Check before you go.")}</p>}
        </section>

        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-display text-xl font-bold">{t("Giriş ücreti", "Admission")}</h2>
          {!pr ? (
            <p className="mt-2 text-sm"><span className="tag tag-unk">{t("bilinmiyor", "unknown")}</span> {p.category === "food" || p.category === "cafe" ? t(`Fiyat seviyesi: ${p.priceLevel ? "₺".repeat(p.priceLevel) : "bilinmiyor"} (RotaGo tahmini, menü fiyatı değil).`, `Price level: ${p.priceLevel ? "₺".repeat(p.priceLevel) : "unknown"} (RotaGo estimate, not a menu price).`) : t("Ücreti resmî bir kaynaktan doğrulayamadık.", "We couldn’t verify the price from an official source.")}</p>
          ) : (
            <>
              <dl className="mt-3 text-sm grid grid-cols-[1fr_auto] gap-y-1.5 tnum">
                {pr.free ? <><dt>{t("Giriş", "Entry")}</dt><dd className="font-semibold">{t("Ücretsiz", "Free")}</dd></> : <>
                  <dt>{t("Yetişkin (T.C. vatandaşı)", "Adult (Turkish citizen)")}</dt><dd className="font-semibold">{pr.adultLocalTRY != null ? `${pr.adultLocalTRY} TL` : unk}</dd>
                  <dt>{t("Yetişkin (yabancı ziyaretçi)", "Adult (foreign visitor)")}</dt><dd className="font-semibold">{pr.adultForeignTRY != null ? `${pr.adultForeignTRY} TL` : pr.adultForeignEUR != null ? `${pr.adultForeignEUR} €` : unk}</dd>
                  <dt>{t("Öğrenci", "Student")}</dt><dd className="font-semibold">{pr.studentTRY != null ? `${pr.studentTRY} TL` : unk}</dd>
                  <dt>Müzekart</dt><dd className="font-semibold">{pr.museumCardValid === true ? t("Geçerli", "Valid") : pr.museumCardValid === false ? t("Geçmez", "Not valid") : unk}</dd>
                </>}
                {/* Charged on top of the ticket for everyone, Müzekart too (Kız Kulesi's boat): the plan adds it, so the page says it */}
                {pr.accessTRY ? <><dt>{t("Zorunlu ulaşım (kişi başı, herkes için)", "Required transfer (per person, everyone)")}</dt><dd className="font-semibold">{pr.accessTRY} TL</dd></> : null}
              </dl>
              {pr.studentCondition && <p className="text-sm mt-2">{t("Öğrenci koşulu", "Student condition")}: {(() => { const c = placeText(lang, p.id, "studentCondition", pr.studentCondition); return <span lang={c.lang}>{c.text}</span>; })()}</p>}
              <p className="text-xs text-muted mt-3">{priceVerified(pr) ? <span className="tag tag-ok">{t("doğrulandı", "verified")}</span> : <span className="tag tag-est">{t("ücret resmî kaynakta doğrulanmadı", "price not confirmed officially")}</span>} <a className="underline" href={pr.source} target="_blank" rel="noopener noreferrer">{t("Kaynak", "Source")}</a>, {t("kontrol", "checked")}: {pr.checkedAt}</p>
            </>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white border border-line p-5 text-sm space-y-1.5">
        <h2 className="font-display text-xl font-bold mb-2">{t("Bilgiler", "Details")}</h2>
        {p.address && <p><span className="font-semibold">{t("Adres", "Address")}:</span> {p.address}</p>}
        <p><span className="font-semibold">{t("Ortalama ziyaret", "Typical visit")}:</span> {p.visitMinutes} {t("dk", "min")} <span className="tag tag-est">{t("tahmin", "estimate")}</span></p>
        <p><span className="font-semibold">{t("İlgi alanı", "Interests")}:</span> {p.interests.map((i) => interestLabel(lang, i)).join(", ")}</p>
        <p><span className="font-semibold">{t("Mekân", "Setting")}:</span> {p.indoor ? t("İç mekân", "Indoors") : t("Açık hava", "Outdoors")}{p.familyFriendly ? t(", aile dostu", ", family friendly") : ""}</p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-pine">{t("Yakındakiler", "Nearby")}</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {nearby.map(({ x, d }) => (
            <li key={x.id}><Link href={`/places/${x.id}`} className="flex justify-between items-center rounded-xl bg-white border border-line p-4 hover:border-pine">
              <span><span className="block font-semibold">{x.name}</span><span className="text-xs text-muted">{categoryLabel(lang, x.category)}</span></span>
              <span className="text-sm tnum text-muted">{d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`} {t("kuş uçuşu", "as the crow flies")}</span>
            </Link></li>
          ))}
        </ul>
      </section>
    </article>
  );
}
