import Link from "next/link";
import { getPlaces } from "@/lib/data";
import { getVenues, type Venue } from "@/lib/venues";
import type { Lang } from "@/lib/lang";
import { categoryLabel, pick } from "@/lib/lang";

const PER_PAGE = 30;
// Same folding as norm() in lib/client.ts, which is client-only: "uskudar" finds Üsküdar.
const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
  .replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a").replace(/î/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
type SP = Record<string, string | string[] | undefined>;
const str = (v: SP[string]) => (typeof v === "string" ? v.slice(0, 80) : "");

export function Venues({ lang, kind, sp }: { lang: Lang; kind: "food" | "stay"; sp: SP }) {
  const t = pick(lang);
  const tab = kind === "stay" ? "konaklama" : "yeme";
  // Lists cover all of Türkiye; İstanbul first because the trip planner is İstanbul-only.
  const city = str(sp.il) || "İstanbul", allCities = city === "hepsi";
  const q = str(sp.q), district = str(sp.ilce), type = str(sp.tur), stars = str(sp.yildiz), alcohol = str(sp.alkol) === "1";
  const all = getVenues().filter((v) => (kind === "stay" ? v.kind === "stay" : v.kind !== "stay"));
  const cities = [...new Set(all.map((v) => v.city).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "tr"));
  const inCity = allCities ? all : all.filter((v) => v.city === city);
  const districts = allCities ? [] : [...new Set(inCity.map((v) => v.district).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "tr"));
  const ilce = districts.includes(district) ? district : ""; // a district left over from another city is dropped
  const types = [...new Set(all.map((v) => v.type))].sort((a, b) => a.localeCompare(b, "tr"));
  const nq = norm(q.trim());
  const list = inCity.filter((v) =>
    (!ilce || v.district === ilce) && (!type || v.type === type) && (!alcohol || v.alcohol) &&
    (!stars || (stars === "0" ? v.stars == null : v.stars === Number(stars))) &&
    (!nq || norm(`${v.name} ${v.district ?? ""}`).includes(nq)));
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number(str(sp.sayfa)) || 1), pages);
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  // Our own reviewed restaurants (with hours and prices) lead the food list on the first page.
  const oursAll = kind === "food" && (city === "İstanbul" || allCities) && !type && !alcohol && !stars
    ? getPlaces().filter((p) => (p.category === "food" || p.category === "cafe") && (!nq || norm(p.name).includes(nq)) && (!ilce || p.district === ilce)) : [];
  const ours = page === 1 ? oursAll : []; // shown on page 1, counted on every page
  const href = (n: number) => `/explore?${new URLSearchParams({ ...Object.fromEntries(Object.entries({ tab, il: city === "İstanbul" ? "" : city, q, ilce, tur: type, yildiz: stars, alkol: alcohol ? "1" : "" }).filter(([, v]) => v)), sayfa: String(n) })}`;
  const field = "h-11 rounded-xl border-2 border-field bg-white px-3";

  return (
    <div className="mt-6">
      <form method="get" action="/explore" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value={tab} />
        <label className="grid gap-1 text-sm font-semibold">{t("Ara", "Search")}
          <input name="q" defaultValue={q} type="search" placeholder={t("Mekân adı", "Venue name")} className={`${field} w-56`} /></label>
        <label className="grid gap-1 text-sm font-semibold">{t("Şehir", "City")}
          <select name="il" defaultValue={city} className={field}><option value="hepsi">{t("Tüm Türkiye", "All of Türkiye")}</option>{cities.map((d) => <option key={d}>{d}</option>)}</select></label>
        {!allCities && <label className="grid gap-1 text-sm font-semibold">{t("İlçe", "District")}
          <select name="ilce" defaultValue={ilce} className={field}><option value="">{t("Hepsi", "All")}</option>{districts.map((d) => <option key={d}>{d}</option>)}</select></label>}
        <label className="grid gap-1 text-sm font-semibold">{t("Tür", "Type")}
          <select name="tur" defaultValue={type} className={field}><option value="">{t("Hepsi", "All")}</option>{types.map((d) => <option key={d}>{d}</option>)}</select></label>
        {kind === "stay" && <label className="grid gap-1 text-sm font-semibold">{t("Yıldız", "Stars")}
          <select name="yildiz" defaultValue={stars} className={field}><option value="">{t("Hepsi", "All")}</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n} aria-label={t(`${n} yıldız`, `${n} ${n === 1 ? "star" : "stars"}`)}>{"★".repeat(n)} {t(`${n} yıldız`, `${n} ${n === 1 ? "star" : "stars"}`)}</option>)}<option value="0">{t("Yıldızsız", "No stars")}</option></select></label>}
        {kind === "food" && <label className="flex h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="alkol" value="1" defaultChecked={alcohol} className="size-5 accent-[#1F3D2B]" />{t("Alkollü", "Serves alcohol")}</label>}
        <button className="btn btn-primary">{t("Filtrele", "Filter")}</button>
        {(q || ilce || type || stars || alcohol || city !== "İstanbul") && <Link href={`/explore?tab=${tab}`} className="min-h-11 px-2 flex items-center underline text-sm">{t("Temizle", "Clear")}</Link>}
      </form>

      <p className="mt-5 text-sm text-muted" role="status">{t(`${list.length + oursAll.length} yer`, `${list.length + oursAll.length} ${list.length + oursAll.length === 1 ? "place" : "places"}`)}</p>
      {list.length + oursAll.length === 0 && (
        <div className="mt-3 rounded-2xl border border-dashed border-line p-6">
          <p className="font-semibold">{t("Bu filtrelerle yer bulunamadı.", "No places match these filters.")}</p>
          <Link href={`/explore?tab=${tab}`} className="btn btn-ghost mt-3">{t("Filtreleri temizle", "Clear filters")}</Link>
        </div>
      )}
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ours.map((p) => (
          <li key={p.id}><Link href={`/places/${p.id}`} className="block h-full rounded-2xl bg-white border border-line p-5 hover:border-pine">
            <p className="text-xs font-semibold text-muted">{categoryLabel(lang, p.category)}, {p.district}</p>
            <p className="font-display text-xl font-bold mt-1 leading-tight">{p.name}</p>
          </Link></li>
        ))}
        {shown.map((v) => <Card key={v.id} v={v} lang={lang} />)}
      </ul>
      {pages > 1 && (
        <nav aria-label={t("Sayfalar", "Pages")} className="mt-6 flex items-center gap-3 text-sm">
          {page > 1 && <Link className="btn btn-ghost" href={href(page - 1)}>{t("Önceki", "Previous")}</Link>}
          <span className="tnum">{page} / {pages}</span>
          {page < pages && <Link className="btn btn-ghost" href={href(page + 1)}>{t("Sonraki", "Next")}</Link>}
        </nav>
      )}
      <p className="mt-8 text-xs text-muted">
        {t("Konum ve web sitesi", "Location and website")} © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> {t("katkıcıları (ODbL)", "contributors (ODbL)")}.{" "}
        {t("Resmî ad, tür ve yıldız", "Official name, type and stars")}: <a className="underline" href="https://www.ktb.gov.tr/genel/searchhotelgenel.aspx?lang=tr" target="_blank" rel="noopener noreferrer">{t("Kültür ve Turizm Bakanlığı belgeli tesisler", "Ministry of Culture and Tourism licensed facilities")}</a>.
      </p>
    </div>
  );
}

function Card({ v, lang }: { v: Venue; lang: Lang }) {
  const t = pick(lang);
  const map = v.osm ? `https://www.openstreetmap.org/${v.osm}` : `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${v.name} ${v.district ?? ""} ${v.city ?? ""}`)}`;
  return (
    <li className="rounded-2xl bg-white border border-line p-5">
      <p className="text-xs font-semibold text-muted">{[v.type, v.district, v.city !== "İstanbul" ? v.city : null, v.stars ? "★".repeat(v.stars) : null].filter(Boolean).join(", ")}</p>
      <p className="font-display text-xl font-bold mt-1 leading-tight">{v.name}</p>
      <p className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        {v.website && <a className="underline" href={v.website} target="_blank" rel="noopener noreferrer">{v.kind === "stay" ? t("Fiyat: otelin sitesinde", "Price: on the hotel’s site") : t("Web sitesi", "Website")}</a>}
        {v.kind === "stay" && !v.website && <span className="tag tag-unk">{t("Fiyat: bilinmiyor", "Price: unknown")}</span>}
        <a className="underline" href={map} target="_blank" rel="noopener noreferrer">{t("Haritada gör", "See on the map")}</a>
        {v.ktb && <span className="tag tag-ok">{t("Bakanlık belgeli", "Ministry licensed")}</span>}
        {v.alcohol && <span className="tag tag-est">{t("Alkollü", "Alcohol")}</span>}
      </p>
    </li>
  );
}
