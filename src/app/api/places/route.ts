import { NextResponse } from "next/server";
import { findPlaces, type Where } from "@/lib/providers/overpass";
import { isProvince } from "@/lib/provinces";
import { isCategory } from "@/lib/taxonomy";
import { isNamedSight } from "@/lib/province-plan";
import { limited } from "@/lib/ratelimit";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

export const maxDuration = 60; // public Overpass mirrors can take ~50 s on a busy day

// Türkiye's bounding box, a little wider than the border.
const inTurkey = (lat: number, lng: number) => lat >= 35.5 && lat <= 42.5 && lng >= 25.5 && lng <= 45.0;

/** GET /api/places?city=Gaziantep[&district=Şahinbey]&cats=cafe,bowling  or  ?lat=..&lng=..&radius=3000&cats=… */
export async function GET(req: Request) {
  const t = pick(await getLang());
  const blocked = limited(req, "places", 90, 60_000, t("Çok fazla arama yaptın. Bir dakika sonra tekrar dene.", "Too many searches. Try again in a minute."));
  if (blocked) return blocked;
  const p = new URL(req.url).searchParams;
  const cats = [...new Set((p.get("cats") ?? "").split(",").filter(isCategory))].slice(0, 12);
  if (!cats.length) return NextResponse.json({ error: t("En az bir kategori seç.", "Pick at least one category.") }, { status: 400 });
  let where: Where;
  const city = p.get("city");
  if (city) {
    if (!isProvince(city)) return NextResponse.json({ error: t("Şehir 81 il listesinde yok.", "That city isn’t one of the 81 provinces.") }, { status: 400 });
    // OSM names are capitalised Turkish-style: "çiğli" / "KADIKÖY" → "Çiğli" / "Kadıköy".
    const district = p.get("district")?.trim().slice(0, 60).toLocaleLowerCase("tr").replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase("tr")) || undefined;
    where = { city, district };
  } else {
    const lat = Number(p.get("lat")), lng = Number(p.get("lng")), radius = Math.min(Math.max(Number(p.get("radius")) || 3000, 300), 20_000);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !inTurkey(lat, lng)) return NextResponse.json({ error: t("Konum Türkiye sınırları içinde değil.", "That location isn’t inside Türkiye.") }, { status: 400 });
    where = { lat, lng, radius };
  }
  try {
    const found = await findPlaces(where, cats);
    const r = p.get("named") === "1" ? { ...found, places: found.places.filter((x) => isNamedSight(x.name)) } : found; // must-see picker: only places the planner keeps
    // A location search never goes into shared caches (CDN, proxies): only city searches are public.
    return NextResponse.json(r, { headers: { "Cache-Control": "city" in where ? "public, max-age=600" : "private, no-store" } });
  } catch {
    return NextResponse.json({ error: t("Yer verisi şu an alınamadı (harita veri sunucusu yanıt vermedi). Birkaç dakika sonra tekrar dene.", "Couldn’t load places right now (the map data server didn’t answer). Try again in a few minutes.") }, { status: 503 });
  }
}
