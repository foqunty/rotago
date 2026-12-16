import type { Metadata } from "next";
import { getPlaces } from "@/lib/data";
import { SavedClient } from "./SavedClient";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Kaydedilenler", "Saved") }; }
export default async function Saved() {
  const t = pick(await getLang());
  const places = getPlaces().map((p) => ({ id: p.id, name: p.name, district: p.district, lat: p.lat, lng: p.lng }));
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Kaydedilenler", "Saved")}</h1>
      <p className="mt-2 text-ink/80">{t("Kaydettiklerin bu tarayıcıda durur; hesap açman gerekmez. İstanbul rotası oluştururken “mutlaka görmek istediklerim” sorusunda öne çıkar.", "Saved places stay in this browser; no account needed. They show up first in the “must see” question when you plan an İstanbul trip.")}</p>
      <SavedClient places={places} />
    </div>
  );
}
