import { NextResponse } from "next/server";
import { findPlaces, type Where } from "@/lib/providers/overpass";
import { isProvince } from "@/lib/provinces";
import { isCategory } from "@/lib/taxonomy";
import { limited } from "@/lib/ratelimit";

export const maxDuration = 60; // public Overpass mirrors can take ~50 s on a busy day

// Türkiye's bounding box, a little wider than the border.
const inTurkey = (lat: number, lng: number) => lat >= 35.5 && lat <= 42.5 && lng >= 25.5 && lng <= 45.0;

/** GET /api/places?city=Gaziantep[&district=Şahinbey]&cats=cafe,bowling  or  ?lat=..&lng=..&radius=3000&cats=… */
export async function GET(req: Request) {
  const blocked = limited(req, "places", 30, 60_000, "Çok fazla arama yaptın. Bir dakika sonra tekrar dene.");
  if (blocked) return blocked;
  const p = new URL(req.url).searchParams;
  const cats = [...new Set((p.get("cats") ?? "").split(",").filter(isCategory))].slice(0, 12);
  if (!cats.length) return NextResponse.json({ error: "En az bir kategori seç." }, { status: 400 });
  let where: Where;
  const city = p.get("city");
  if (city) {
    if (!isProvince(city)) return NextResponse.json({ error: "Şehir 81 il listesinde yok." }, { status: 400 });
    const district = p.get("district")?.trim().slice(0, 60) || undefined;
    where = { city, district };
  } else {
    const lat = Number(p.get("lat")), lng = Number(p.get("lng")), radius = Math.min(Math.max(Number(p.get("radius")) || 3000, 300), 20_000);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !inTurkey(lat, lng)) return NextResponse.json({ error: "Konum Türkiye sınırları içinde değil." }, { status: 400 });
    where = { lat, lng, radius };
  }
  try {
    const r = await findPlaces(where, cats);
    return NextResponse.json(r, { headers: { "Cache-Control": "public, max-age=600" } });
  } catch {
    return NextResponse.json({ error: "Yer verisi şu an alınamadı (OpenStreetMap sunucusu yanıt vermedi). Birkaç dakika sonra tekrar dene." }, { status: 503 });
  }
}
