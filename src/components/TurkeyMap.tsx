"use client";
import { useEffect, useRef } from "react";
import { useLang } from "./LangProvider";
import { pick } from "@/lib/lang";

const NAMED = ["İstanbul", "Ankara", "Antalya", "Van", "İzmir", "Trabzon", "Gaziantep"]; // the first four on phones

// The home page's still map: real OpenStreetMap tiles of Türkiye with a dot for each of the 81 provinces.
export default function TurkeyMap({ provinces }: { provinces: { city: string; lat: number; lng: number }[] }) {
  const t = pick(useLang());
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null, cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      map = L.map(el.current, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0.25 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' }).addTo(map);
      map.attributionControl.setPrefix(false); // no Leaflet link or flag; the OSM tile licence needs only its credit
      const wide = el.current.clientWidth >= 768;
      // Türkiye's extent; on wide screens the card sits on the left, so the country is drawn to its right.
      map.fitBounds([[35.8, 25.7], [42.1, 44.8]], { paddingTopLeft: [wide ? 500 : 8, wide ? 30 : 8], paddingBottomRight: [wide ? 30 : 8, wide ? 30 : 56] });
      for (const p of provinces) {
        L.circleMarker([p.lat, p.lng], { radius: 5, color: "#fff", weight: 2, fillColor: "#1F3D2B", fillOpacity: 1, interactive: false }).addTo(map);
        if (NAMED.indexOf(p.city) > -1 && NAMED.indexOf(p.city) < (wide ? 7 : 4)) L.tooltip({ permanent: true, direction: "top", offset: [0, -6], className: "rg-chip" }).setLatLng([p.lat, p.lng]).setContent(p.city).addTo(map);
      }
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [provinces]);
  return <div ref={el} className="rg-map rg-map-soft h-full w-full z-0" role="img" aria-label={t("Türkiye haritası: 81 il", "Map of Türkiye: 81 provinces")} />;
}
