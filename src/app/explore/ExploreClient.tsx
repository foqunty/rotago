"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Place } from "@/lib/types";
import { CATEGORY_LABEL, DAY_KEYS, ZONES, ZONE_LABEL, type Category, type Zone } from "@/lib/labels";
import { categoryLabel, pick, zoneLabel } from "@/lib/lang";
import { useLang } from "@/components/LangProvider";
import Image from "next/image";
import { norm, track } from "@/lib/client";
import { closedOnDate } from "@/lib/engine";
import type { ProvinceHit } from "@/lib/province-search";
import { placeText } from "@/lib/place-en";

type Lite = Pick<Place, "id" | "name" | "category" | "zone" | "district" | "interests" | "hours" | "familyFriendly" | "indoor" | "description"> & {
  free: boolean; freeVerified: boolean; studentPrice: boolean; priceLevel: number | null; photo: string | null;
};

function openNow(p: Lite): boolean | null {
  if (!p.hours) return null;
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (closedOnDate(p, iso)) return false; // fixed dates and bayram days, same rule as the planner
  const w = p.hours[DAY_KEYS[now.getDay()]];
  if (w === undefined) return null;
  if (w === null) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  const [o, c] = w.map((s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; });
  const last = c - (p.hours.lastEntryMinutesBeforeClose ?? 0); // "open" = you can still get in
  return c <= o ? m >= o || m < last : m >= o && m < last; // a window past midnight (18:00-02:00) wraps
}

const QUICK = [
  { id: "open", label: "Şu an açık", en: "Open now" },
  { id: "free", label: "Ücretsiz", en: "Free" },
  { id: "student", label: "Öğrenci fiyatı var", en: "Student price" },
  { id: "family", label: "Aileye uygun", en: "Family friendly" },
  { id: "indoor", label: "İç mekân", en: "Indoors" },
] as const;

export function ExploreClient({ places, initialQ = "", initialZone, elsewhere = [] }: { places: Lite[]; initialQ?: string; initialZone?: Zone; elsewhere?: ProvinceHit[] }) {
  const lang = useLang();
  const t = pick(lang);
  const [q, setQ] = useState(initialQ);
  const [zone, setZone] = useState<Zone | "all">(initialZone ?? "all");
  const [cat, setCat] = useState<Category | "all">("all");
  const [quick, setQuick] = useState<string[]>([]);
  const searched = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { track("explore_opened"); }, []);
  useEffect(() => {
    if (!q) return;
    clearTimeout(searched.current);
    searched.current = setTimeout(() => track("search_performed", { len: q.length }), 800);
  }, [q]);

  // "Open now" must follow the clock while the page stays open.
  const [tick, setTick] = useState(0);
  useEffect(() => { const h = setInterval(() => setTick((n) => n + 1), 60_000); return () => clearInterval(h); }, []); // Open/Closed badges show without the filter too
  const cats = useMemo(() => [...new Set(places.map((p) => p.category))], [places]);
  const list = useMemo(() => {
    const nq = norm(q.trim());
    return places.filter((p) => {
      if (zone !== "all" && p.zone !== zone) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (nq && !norm(`${p.name} ${p.district} ${ZONE_LABEL[p.zone]} ${CATEGORY_LABEL[p.category]} ${zoneLabel("en", p.zone)} ${categoryLabel("en", p.category)}`).includes(nq)) return false;
      if (quick.includes("open") && openNow(p) !== true) return false;
      if (quick.includes("free") && !p.free) return false;
      if (quick.includes("student") && !p.studentPrice) return false;
      if (quick.includes("family") && !p.familyFriendly) return false;
      if (quick.includes("indoor") && !p.indoor) return false;
      return true;
    });
  }, [places, q, zone, cat, quick, tick]); // eslint-disable-line react-hooks/exhaustive-deps -- tick only re-runs the clock check

  const showElsewhere = q.trim() === initialQ.trim() && zone === "all" && cat === "all" && quick.length === 0; // same rule for the note and the section
  const toggle = (id: string) => setQuick((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const clear = () => { setQ(""); setZone("all"); setCat("all"); setQuick([]); };

  return (
    <div className="mt-6">
      <label htmlFor="q" className="block mb-1 text-sm font-semibold">{t("Yer, semt ya da kategori ara", "Search a place, district or category")}</label>
      <input id="q" type="search" placeholder={t("Yer, semt ya da kategori", "Place, district or category")} value={q} onChange={(e) => setQ(e.target.value)}
        className="w-full md:max-w-xl h-12 rounded-full border border-line bg-white px-5" />
      <details className="mt-4 rounded-xl border border-line bg-white">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold">{t("Filtrele: semt, tür, açık olanlar", "Filter: area, type, open now")} {(zone !== "all" ? 1 : 0) + (cat !== "all" ? 1 : 0) + quick.length > 0 && <span className="ml-1 rounded-full bg-pine px-2 text-xs text-white tnum">{(zone !== "all" ? 1 : 0) + (cat !== "all" ? 1 : 0) + quick.length}</span>}</summary>
        <div className="p-3 pt-0">
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Semt", "District")}>
        <button className="chip shrink-0" aria-pressed={zone === "all"} onClick={() => setZone("all")}>{t("Tüm bölgeler", "All areas")}</button>
        {ZONES.map((z) => <button key={z} className="chip shrink-0" aria-pressed={zone === z} onClick={() => setZone(z)}>{zoneLabel(lang, z)}</button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Kategori", "Category")}>
        <button className="chip shrink-0" aria-pressed={cat === "all"} onClick={() => setCat("all")}>{t("Hepsi", "All")}</button>
        {cats.map((c) => <button key={c} className="chip shrink-0" aria-pressed={cat === c} onClick={() => setCat(c)}>{categoryLabel(lang, c)}</button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Filtreler", "Filters")}>
        {QUICK.map((f) => <button key={f.id} className="chip shrink-0" aria-pressed={quick.includes(f.id)} onClick={() => toggle(f.id)}>{t(f.label, f.en)}</button>)}
      </div>
        </div>
      </details>

      <p className="mt-5 text-sm text-muted" role="status">{t(`${list.length} yer`, `${list.length} place${list.length === 1 ? "" : "s"}`)}{showElsewhere && elsewhere.length > 0 && t(` İstanbul’da · diğer illerde ${elsewhere.length}`, ` in İstanbul · ${elsewhere.length} in other provinces`)}</p>
      {list.length === 0 && showElsewhere && elsewhere.length > 0 ? null /* the counter above already says the results are in other provinces */ : list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">{showElsewhere && elsewhere.length ? t("İstanbul’da bu aramaya uyan yer yok; diğer illerdeki sonuçlar aşağıda.", "Nothing in İstanbul matches; results in other provinces are below.") : t("Bu filtrelere uyan yer yok.", "No places match these filters.")}</p>
          {!(showElsewhere && elsewhere.length) && <><p className="text-sm text-muted mt-1">{quick.includes("open") ? t("“Şu an açık” filtresi yalnızca saati doğrulanmış yerleri gösterir. Filtreleri temizleyip tekrar dene.", "“Open now” only shows places with verified hours. Clear the filters and try again.") : t("Filtreleri temizleyip tekrar dene.", "Clear the filters and try again.")}</p>
          <button onClick={clear} className="btn btn-ghost mt-4">{t("Filtreleri temizle", "Clear filters")}</button></>}
        </div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => {
            const open = openNow(p);
            return (
              <li key={p.id}>
                <Link href={`/places/${p.id}`} className="block h-full overflow-hidden rounded-2xl bg-white border border-line hover:border-pine transition-colors">
                  {p.photo && <span className="relative block aspect-[16/9] bg-tint"><Image src={p.photo} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" priority={i < 2} /></span>}
                  <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
                    <span>{categoryLabel(lang, p.category)}, {p.district}</span>
                    {open === true && <span className="tag tag-info">{t("Şu an açık", "Open now")}</span>}
                    {open === false && <span className="tag tag-info">{t("Şu an kapalı", "Closed now")}</span>}
                  </div>
                  <p className="font-display text-xl font-bold mt-2 leading-tight">{p.name}</p>
                  {(() => { const d = placeText(lang, p.id, "description", p.description); return <p lang={d.lang} className="text-sm text-ink/75 mt-2 line-clamp-2">{d.text}</p>; })()}
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {p.free && (p.freeVerified ? <span className="tag tag-ok">{t("Ücretsiz", "Free")}</span> : <span className="tag tag-est">{t("Ücretsiz (doğrulanmadı)", "Free (unconfirmed)")}</span>)}
                    {p.studentPrice && <span className="tag tag-info">{t("Öğrenci fiyatı", "Student price")}</span>}
                    {p.priceLevel && <span className="tag tag-est" aria-label={t(`Fiyat seviyesi ${p.priceLevel} / 4`, `Price level ${p.priceLevel} of 4`)}>{"₺".repeat(p.priceLevel)}</span>}
                    {!p.hours && <span className="tag tag-unk">{t("Saat doğrulanmadı", "Hours not verified")}</span>}
                  </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {/* Other provinces: OSM snapshots, searched on the server for the query the page was opened with. */}
      {q.trim().length >= 3 && zone === "all" && cat === "all" && quick.length === 0 && (showElsewhere ? /* İstanbul-only filters (area, verified hours, prices) can't apply to OSM data */ elsewhere.length > 0 && (
        <section className="mt-8" aria-labelledby="elsewhere">
          <h2 id="elsewhere" className="font-display text-2xl font-bold text-pine">{t("Diğer illerde", "In other provinces")}</h2>
          <p className="text-sm text-muted mt-1">{t("Saat ve ücretler doğrulanmadı.", "Hours and prices not verified.")}</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {elsewhere.map((p) => (
              <li key={p.id}><Link href={`/places/${p.id}`} className="block rounded-2xl bg-white border border-line p-4 hover:border-pine">
                <span className="font-semibold">{p.name}</span>
                <span className="block text-sm text-muted">{p.city} · {t(p.categoryTr, p.categoryEn)}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      ) : (
        <Link href={`/explore?q=${encodeURIComponent(q.trim())}`} className="btn btn-ghost mt-6">{t("Diğer illerde de ara", "Search other provinces too")}</Link>
      ))}
    </div>
  );
}
