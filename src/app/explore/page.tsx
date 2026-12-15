import type { Metadata } from "next";
import { getPlaces } from "@/lib/data";
import { ExploreClient } from "./ExploreClient";

export const metadata: Metadata = { title: "Keşfet" };

export default function Explore() {
  const places = getPlaces().map((p) => ({
    id: p.id, name: p.name, category: p.category, zone: p.zone, district: p.district, interests: p.interests,
    free: p.price?.free === true, hours: p.hours, studentPrice: p.price?.studentTRY != null, priceLevel: p.priceLevel ?? null,
    vegetarian: p.vegetarian ?? null, familyFriendly: p.familyFriendly, indoor: p.indoor, description: p.description,
  }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-forest">İstanbul’u keşfet</h1>
      <p className="mt-2 text-ink/80 max-w-2xl">Konum izni istemiyoruz. Semt seç, kategori seç ya da ara: “uskudar” yazsan da Üsküdar’ı bulur.</p>
      <ExploreClient places={places} />
    </div>
  );
}
