import type { Metadata } from "next";
import Link from "next/link";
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
      <p className="mt-2 text-ink/80">{t("Kaydettiklerin bu tarayıcıda durur; hesap açman gerekmez. Rota planlarken son adımdaki “mutlaka görmek istediğin yer” listesinde kaydettiğin müze ve tarihî yerler ★ ile işaretlenir; seçersen plan onları açık oldukları bir güne koymaya çalışır, sığmazsa söyler.", "Saved places stay in this browser; no account needed. When you plan a trip, saved museums and historic sites are marked with a ★ in the last step’s “must see” list; pick them and the plan tries to fit them on a day they’re open, and says so if they don’t fit.")}{" "}
        <Link href="/onboarding" className="inline-flex min-h-11 items-center font-semibold text-pine underline">{t("Rota planla", "Plan a trip")}</Link></p>
      <SavedClient places={places} />
    </div>
  );
}
