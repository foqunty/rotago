import type { Metadata } from "next";
import { getPlaces } from "@/lib/data";
import { SavedClient } from "./SavedClient";
export const metadata: Metadata = { title: "Kaydedilenler" };
export default function Saved() {
  const places = getPlaces().map((p) => ({ id: p.id, name: p.name, district: p.district, lat: p.lat, lng: p.lng }));
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-forest">Kaydedilenler</h1>
      <p className="mt-2 text-ink/80">Kaydettiklerin bu tarayıcıda durur; hesap açman gerekmez. Rota oluştururken “mutlaka görmek istediklerim” sorusunda öne çıkar.</p>
      <SavedClient places={places} />
    </div>
  );
}
