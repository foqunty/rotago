import { getLang } from "@/lib/lang-server";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasCalendar, hasGroup } from "@/lib/packages";
import { fold } from "@/lib/ics";


const esc = (s: string) => s.replace(/[\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
// UTC times: a calendar that can't resolve the "Europe/Istanbul" name still imports the right hour (Türkiye is UTC+3 all year).
const stamp = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+03:00`).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

export async function GET(req: Request, ctx: RouteContext<"/api/trips/[id]/calendar">) {
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  const en = (await getLang()) === "en";
  const shared = !!trip && hasGroup(trip.packageId) && validShareKey(trip.id, new URL(req.url).searchParams.get("k"));
  if (!trip || (!shared && (!owner || !safeEqual(trip.ownerHash, owner)))) return new Response(en ? "Not found" : "Bulunamadı", { status: 404 });
  if (!hasCalendar(trip.packageId)) return new Response(en ? "Adding to the calendar opens with the full plan." : "Takvime ekleme tam planla açılır.", { status: 402 });
  const plan = en && trip.planEn ? trip.planEn : trip.plan;
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = plan.days.flatMap((d) => d.items.map((it, i) => [
    "BEGIN:VEVENT",
    `UID:${trip.id}-${d.index}-${i}-${it.placeId.replace(/[^\w-]/g, "")}@rotago`, // a swapped stop gets its own UID, so a re-import doesn't overwrite another place's event
    `DTSTAMP:${now}`,
    `DTSTART:${stamp(d.date, it.start)}`,
    `DTEND:${stamp(d.date, it.end)}`,
    `SUMMARY:${esc(it.name)}`,
    `GEO:${it.lat};${it.lng}`,
    `DESCRIPTION:${esc(`${en ? "Directions" : "Yol tarifi"}: https://www.google.com/maps/dir/?api=1&destination=${it.lat},${it.lng}`)}`,
    "END:VEVENT",
  ].join("\r\n")));
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RotaGo//TR", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n")
    .split("\r\n").map(fold).join("\r\n") + "\r\n"; // RFC 5545: every line ends with CRLF, the last one too
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="rotago-${trip.id.slice(0, 8)}.ics"`, "Cache-Control": "private, no-store" },
  });
}
