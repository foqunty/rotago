import Link from "next/link";
import { getPlaces } from "@/lib/data";
import { getVenues } from "@/lib/venues";
import { ZONES } from "@/lib/types";
import type { Lang } from "@/lib/lang";
import { categoryLabel, pick, zoneLabel } from "@/lib/lang";

const TYPE: Record<string, [string, string]> = {
  hotel: ["Otel", "Hotel"], restaurant: ["Restoran", "Restaurant"], theatre: ["Tiyatro", "Theatre"], cinema: ["Sinema", "Cinema"],
  arts_centre: ["Kültür merkezi", "Arts centre"], nightclub: ["Gece kulübü", "Nightclub"], bar: ["Bar", "Bar"],
};

export function Venues({ lang, kind }: { lang: Lang; kind: "food" | "stay" }) {
  const t = pick(lang);
  const venues = getVenues().filter((v) => (kind === "stay" ? v.kind === "stay" : v.kind !== "stay"));
  const ours = kind === "food" ? getPlaces().filter((p) => p.category === "food" || p.category === "cafe") : [];
  return (
    <div className="mt-6 space-y-8">
      {ZONES.map((z) => {
        const vs = venues.filter((v) => v.zone === z);
        const ps = ours.filter((p) => p.zone === z);
        if (!vs.length && !ps.length) return null;
        return (
          <section key={z}>
            <h2 className="font-display text-2xl font-bold text-pine">{zoneLabel(lang, z)}</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ps.map((p) => (
                <li key={p.id}><Link href={`/places/${p.id}`} className="block h-full rounded-2xl bg-white border border-line p-5 hover:border-pine">
                  <p className="text-xs font-semibold text-muted">{categoryLabel(lang, p.category)}, {p.district}</p>
                  <p className="font-display text-xl font-bold mt-1 leading-tight">{p.name}</p>
                </Link></li>
              ))}
              {vs.map((v) => (
                <li key={v.id} className="rounded-2xl bg-white border border-line p-5">
                  <p className="text-xs font-semibold text-muted">{t(...(TYPE[v.type] ?? [v.type, v.type]))}, {v.district}{v.stars ? `, ${"★".repeat(v.stars)}` : ""}</p>
                  <p className="font-display text-xl font-bold mt-1 leading-tight">{v.name}</p>
                  <p className="mt-3 flex flex-wrap gap-3 text-sm">
                    {v.website && <a className="underline" href={v.website} target="_blank" rel="noopener noreferrer">{t("Web sitesi", "Website")}</a>}
                    <a className="underline" href={`https://www.openstreetmap.org/${v.osm}`} target="_blank" rel="noopener noreferrer">{t("Haritada", "On the map")}</a>
                    {kind === "stay" && <span className="tag tag-unk">{t("Fiyat: bilinmiyor", "Price: unknown")}</span>}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-xs text-muted">{t("Konum ve web sitesi verisi", "Location and website data")} © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> {t("katkıcıları (ODbL)", "contributors (ODbL)")}.</p>
    </div>
  );
}
