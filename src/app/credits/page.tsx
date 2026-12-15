import type { Metadata } from "next";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { getPlace } from "@/lib/data";
import { allPhotos } from "@/lib/photos";
import { PhotoCredit } from "@/components/PhotoCredit";
import { ZONE_LABEL, type Zone } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Fotoğraf kaynakları", "Photo credits") }; }

export default async function Credits() {
  const t = pick(await getLang());
  return (
    <article className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Fotoğraf kaynakları", "Photo credits")}</h1>
      <p className="mt-2 text-ink/80">{t("Fotoğraflar Wikimedia Commons’tan, serbest lisanslarıyla kullanıldı ve küçültüldü.", "Photos come from Wikimedia Commons, used under their free licences and resized.")}</p>
      <ul className="mt-6 space-y-2 text-sm">
        {allPhotos().map((p) => (
          <li key={p.id}><b>{p.id.startsWith("zone-") ? ZONE_LABEL[p.id.slice(5) as Zone] : getPlace(p.id)?.name ?? p.id}</b>{" "}
            <PhotoCredit p={p} label={t("Fotoğraf", "Photo")} /></li>
        ))}
      </ul>
      <p className="mt-8 text-sm">{t("Harita, konaklama ve yeme-içme mekânlarının konum verisi", "Map, accommodation and venue location data")} © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> {t("katkıcıları (ODbL)", "contributors (ODbL)")}.</p>
    </article>
  );
}
