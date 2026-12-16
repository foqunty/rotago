"use client";
import { useEffect, useRef } from "react";
import type { Map as LMap } from "leaflet";
import { useLang } from "./LangProvider";
import { pick } from "@/lib/lang";

export interface Pin { lat: number; lng: number; label: string; n: number; color: string; selected?: boolean; time?: string }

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
          maxZoom: 19, attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
        }).addTo(map.current);
        map.current.attributionControl.setPrefix(false); // no Leaflet link or flag; the OSM tile licence needs only its credit
      }
      const m = map.current;
      // Names come from OSM (anyone can edit them): Leaflet renders tooltip strings as HTML, so pass text nodes only.
      const text = (s: string) => Object.assign(document.createElement("span"), { textContent: s });
      m.eachLayer((l) => { if (!(l instanceof L.TileLayer)) m.removeLayer(l); });
      m.off("zoomend");
      const markers: L.Marker[] = [];
      const pts: [number, number][] = [];
      if (base) {
        L.circleMarker([base.lat, base.lng], { radius: 7, color: "#1F3D2B", fillColor: "#EEF2EA", fillOpacity: 1, weight: 3 })
          .bindTooltip(text(`${t("Başlangıç", "Start")}: ${base.label}`)).addTo(m);
        pts.push([base.lat, base.lng]);
      }
      const icon = (p: Pin, dx = 0, dy = 0) => L.divIcon({ className: "", html: `<div class="rg-marker" style="background:${p.color};${p.selected ? "transform:scale(1.25)" : ""}">${p.n}</div>`, iconSize: [44, 44], iconAnchor: [22 - dx, 22 - dy] }); // 44px hit area around the 28px dot
      pins.forEach((p, i) => {
        const mk = L.marker([p.lat, p.lng], { icon: icon(p), title: p.label, keyboard: true, zIndexOffset: p.selected ? 1000 : 0 }).on("click", () => onSelect?.(i)).addTo(m);
        markers.push(mk);
        // Selected stop gets a name chip; the others keep the name in the marker title.
        if (p.selected) mk.bindTooltip(text(p.label), { permanent: true, direction: "auto", offset: [14, 0], className: "rg-chip" });
        pts.push([p.lat, p.lng]);
      });
      // Straight dashed lines show order only; they are not walking or driving routes.
      if (pins.length > 1) {
        const line = pins.map((p) => [p.lat, p.lng] as [number, number]);
        L.polyline(line, { color: "#fff", weight: 8, opacity: 0.9, interactive: false }).addTo(m);
        L.polyline(line, { color: "#1F3D2B", weight: 4, dashArray: "2 9", lineCap: "round", interactive: false }).addTo(m);
      }
      // Stops closer than a dot's width at this zoom fan out around the first one, so every number stays readable and tappable.
      const spread = () => {
        const taken: { x: number; y: number }[] = []; // where dots are actually drawn
        const free = (x: number, y: number) => taken.every((q) => Math.hypot(q.x - x, q.y - y) >= 30);
        markers.forEach((mk, i) => {
          const pt = m.latLngToContainerPoint(mk.getLatLng());
          let x = pt.x, y = pt.y;
          for (let k = 0; k < 18 && !free(x, y); k++) { // rings of 6 around the true spot, 30px then 60px then 90px out
            const a = ((k % 6) * 60 - 90) * (Math.PI / 180), r = 30 * (1 + Math.floor(k / 6));
            x = pt.x + r * Math.cos(a); y = pt.y + r * Math.sin(a);
          }
          taken.push({ x, y });
          mk.setIcon(icon(pins[i], Math.round(x - pt.x), Math.round(y - pt.y)));
        });
      };
      if (pts.length) m.fitBounds(L.latLngBounds(pts).pad(0.2), { maxZoom: 15 });
      spread();
      m.on("zoomend", spread);
    })();
    return () => { cancelled = true; };
  }, [pins, base, onSelect, lang]); // eslint-disable-line react-hooks/exhaustive-deps -- t derives from lang

  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);
  return (
    <div>
      <div ref={el} className="rg-map h-60 md:h-full md:min-h-[480px] w-full rounded-2xl border border-line z-0" role="region" aria-label={t("Rota haritası", "Trip map")} />
      <p className="text-xs text-muted mt-1">{t("Kesikli çizgi yalnızca sırayı gösterir, yol tarifi değildir.", "The dashed line only shows the order, not the actual route.")}</p>
    </div>
  );
}
