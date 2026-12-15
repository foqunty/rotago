import type { Metadata } from "next";
import { getPlaces } from "@/lib/data";
import { ExploreClient } from "./ExploreClient";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { ZONES, type Zone } from "@/lib/types";
import { photo } from "@/lib/photos";

export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Keşfet", "Explore") }; }

export default async function Explore(props: PageProps<"/explore">) {
  const t = pick(await getLang());
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const zone = ZONES.find((z) => z === sp.zone) as Zone | undefined;
  const places = getPlaces().map((p) => ({
    id: p.id, name: p.name, category: p.category, zone: p.zone, district: p.district, interests: p.interests,
    free: p.price?.free === true, hours: p.hours, studentPrice: p.price?.studentTRY != null, priceLevel: p.priceLevel ?? null,
    vegetarian: p.vegetarian ?? null, familyFriendly: p.familyFriendly, indoor: p.indoor, description: p.description,
    photo: photo(p.id)?.src ?? null,
  }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("İstanbul’u keşfet", "Explore Istanbul")}</h1>
      <p className="mt-2 text-ink/80 max-w-2xl">{t("Konum izni istemiyoruz. Semt seç, kategori seç ya da ara: “uskudar” yazsan da Üsküdar’ı bulur.", "We don’t ask for your location. Pick a district or category, or search: “uskudar” finds Üsküdar too.")}</p>
      <ExploreClient key={`${q}|${zone ?? ""}`} places={places} initialQ={q} initialZone={zone} />
    </div>
  );
}
