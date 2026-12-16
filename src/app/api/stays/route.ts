import { NextResponse } from "next/server";
import { getVenues } from "@/lib/venues";
import { isProvince } from "@/lib/provinces";
import { limited } from "@/lib/ratelimit";

const low = (s: string) => s.toLocaleLowerCase("tr").trim();

/** Licensed places to stay (Kültür ve Turizm Bakanlığı list) with a known location, for "Kaldığın yer" in the wizard. */
export async function GET(req: Request) {
  const blocked = limited(req, "stays", 60, 60_000, "Too many requests.");
  if (blocked) return blocked;
  const u = new URL(req.url), city = u.searchParams.get("city") ?? "", q = low(u.searchParams.get("q") ?? "").slice(0, 40);
  if (!isProvince(city)) return NextResponse.json({ error: "city" }, { status: 400 });
  const stays = getVenues()
    .filter((v) => v.kind === "stay" && v.city === city && v.lat != null && v.lng != null && (!q || low(v.name).includes(q)))
    .slice(0, 8)
    .map((v) => ({ id: v.id, name: v.name.trim().slice(0, 80), type: v.type, district: v.district, lat: v.lat, lng: v.lng }));
  return NextResponse.json({ stays }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
