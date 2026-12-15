"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABEL, Category, DAY_KEYS, Place, Zone, ZONES, ZONE_LABEL } from "@/lib/types";
import { norm, track } from "@/lib/client";

type Lite = Pick<Place, "id" | "name" | "category" | "zone" | "district" | "interests" | "hours" | "familyFriendly" | "indoor" | "description"> & {
  free: boolean; studentPrice: boolean; priceLevel: number | null; vegetarian: boolean | null;
};

function openNow(p: Lite): boolean | null {
  if (!p.hours) return null;
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
  const w = p.hours[DAY_KEYS[now.getDay()]];
  if (w === undefined) return null;
  if (w === null) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  const [o, c] = w.map((s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; });
  return m >= o && m < c;
}

const QUICK = [
  { id: "open", label: "Şu an açık" },
  { id: "free", label: "Ücretsiz" },
  { id: "student", label: "Öğrenci fiyatı var" },
  { id: "family", label: "Aile dostu" },
  { id: "indoor", label: "Kapalı alan" },
  { id: "veg", label: "Vejetaryen" },
] as const;

export function ExploreClient({ places }: { places: Lite[] }) {
  const [q, setQ] = useState("");
  const [zone, setZone] = useState<Zone | "all">("all");
  const [cat, setCat] = useState<Category | "all">("all");
  const [quick, setQuick] = useState<string[]>([]);
  const searched = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { track("explore_opened"); }, []);
  useEffect(() => {
    if (!q) return;
    clearTimeout(searched.current);
    searched.current = setTimeout(() => track("search_performed", { len: q.length }), 800);
  }, [q]);

  const cats = useMemo(() => [...new Set(places.map((p) => p.category))], [places]);
  const list = useMemo(() => {
    const nq = norm(q.trim());
    return places.filter((p) => {
      if (zone !== "all" && p.zone !== zone) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (nq && !norm(`${p.name} ${p.district} ${ZONE_LABEL[p.zone]} ${CATEGORY_LABEL[p.category]}`).includes(nq)) return false;
      if (quick.includes("open") && openNow(p) !== true) return false;
      if (quick.includes("free") && !p.free) return false;
      if (quick.includes("student") && !p.studentPrice) return false;
      if (quick.includes("family") && !p.familyFriendly) return false;
      if (quick.includes("indoor") && !p.indoor) return false;
      if (quick.includes("veg") && p.vegetarian !== true) return false;
      return true;
    });
  }, [places, q, zone, cat, quick]);

  const toggle = (id: string) => setQuick((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const clear = () => { setQ(""); setZone("all"); setCat("all"); setQuick([]); };

  return (
    <div className="mt-6">
      <label htmlFor="q" className="sr-only">Ara</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Yer, semt ya da kategori ara"
        className="w-full md:max-w-xl h-12 rounded-full border border-line bg-white px-5" />
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Semt">
        <button className="chip shrink-0" aria-pressed={zone === "all"} onClick={() => setZone("all")}>Bütün semtler</button>
        {ZONES.map((z) => <button key={z} className="chip shrink-0" aria-pressed={zone === z} onClick={() => setZone(z)}>{ZONE_LABEL[z]}</button>)}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Kategori">
        <button className="chip shrink-0" aria-pressed={cat === "all"} onClick={() => setCat("all")}>Hepsi</button>
        {cats.map((c) => <button key={c} className="chip shrink-0" aria-pressed={cat === c} onClick={() => setCat(c)}>{CATEGORY_LABEL[c]}</button>)}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtreler">
        {QUICK.map((f) => <button key={f.id} className="chip shrink-0" aria-pressed={quick.includes(f.id)} onClick={() => toggle(f.id)}>{f.label}</button>)}
      </div>

      <p className="mt-5 text-sm text-muted" role="status">{list.length} yer</p>
      {list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">Bu filtrelere uyan yer yok.</p>
          <p className="text-sm text-muted mt-1">“Şu an açık” filtresi yalnızca saati doğrulanmış yerleri gösterir. Filtreleri temizleyip tekrar dene.</p>
          <button onClick={clear} className="btn btn-ghost mt-4">Filtreleri temizle</button>
        </div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const open = openNow(p);
            return (
              <li key={p.id}>
                <Link href={`/places/${p.id}`} className="block h-full rounded-2xl bg-white border border-line p-5 hover:border-forest transition-colors">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
                    <span>{CATEGORY_LABEL[p.category]} · {p.district}</span>
                    {open === true && <span className="tag tag-ok">Açık</span>}
                    {open === false && <span className="tag tag-unk">Kapalı</span>}
                  </div>
                  <p className="font-display text-xl font-bold mt-2 leading-tight">{p.name}</p>
                  <p className="text-sm text-ink/75 mt-2 line-clamp-2">{p.description}</p>
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {p.free && <span className="tag tag-ok">Ücretsiz</span>}
                    {p.studentPrice && <span className="tag tag-ok">Öğrenci fiyatı</span>}
                    {p.priceLevel && <span className="tag tag-est">{"₺".repeat(p.priceLevel)}</span>}
                    {!p.hours && <span className="tag tag-unk">Saat doğrulanmadı</span>}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
