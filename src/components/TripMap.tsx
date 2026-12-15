"use client";
import { useEffect, useRef } from "react";
import type { Map as LMap } from "leaflet";
import { useLang } from "./LangProvider";
import { pick } from "@/lib/lang";

export interface Pin { lat: number; lng: number; label: string; n: number; color: string; selected?: boolean }

export default function TripMap({ pins, base, onSelect }: { pins: Pin[]; base?: { lat: number; lng: number; label: string }; onSelect?: (i: number) => void }) {
  const lang = useLang();
  const t = pick(lang);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      if (!map.current) {
        // On touch screens one finger scrolls the page; the map pans with two fingers or the zoom buttons.
        map.current = L.map(el.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tapTolerance: 20 });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map.current);
      }
      const m = map.current;
      m.eachLayer((l) => { if (!(l instanceof L.TileLayer)) m.removeLayer(l); });
      const pts: [number, number][] = [];
      if (base) {
        L.circleMarker([base.lat, base.lng], { radius: 7, color: "#1F3D2B", fillColor: "#EEF2EA", fillOpacity: 1, weight: 3 })
          .bindTooltip(`${t("Başlangıç", "Start")}: ${base.label}`).addTo(m);
        pts.push([base.lat, base.lng]);
      }
      pins.forEach((p, i) => {
        const icon = L.divIcon({ className: "", html: `<div class="rg-marker" style="background:${p.color};${p.selected ? "transform:scale(1.25)" : ""}">${p.n}</div>`, iconSize: [44, 44], iconAnchor: [22, 22] }); // 44px hit area around the 28px dot
        L.marker([p.lat, p.lng], { icon, title: p.label, keyboard: true }).on("click", () => onSelect?.(i)).bindPopup(p.label).addTo(m);
        pts.push([p.lat, p.lng]);
      });
      // Straight dashed lines show order only; they are not walking or driving routes.
      if (pins.length > 1) L.polyline(pins.map((p) => [p.lat, p.lng]), { color: "#1F3D2B", weight: 2, dashArray: "4 6", opacity: 0.7 }).addTo(m);
      if (pts.length) m.fitBounds(L.latLngBounds(pts).pad(0.2), { maxZoom: 15 });
    })();
    return () => { cancelled = true; };
  }, [pins, base, onSelect, lang]); // eslint-disable-line react-hooks/exhaustive-deps -- t derives from lang

  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);
  return (
    <div>
      <div ref={el} className="h-60 md:h-full md:min-h-[480px] w-full rounded-2xl border border-line z-0" role="region" aria-label={t("Rota haritası", "Trip map")} />
      <p className="text-xs text-muted mt-1">{t("Kesikli çizgi yalnızca sırayı gösterir, yol tarifi değildir.", "The dashed line only shows the order, not the actual route.")}</p>
    </div>
  );
}
