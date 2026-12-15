"use client";
import { useEffect, useRef } from "react";
import type { Map as LMap } from "leaflet";
import { useLang } from "./LangProvider";
import { pick } from "@/lib/lang";

export interface Pin { lat: number; lng: number; label: string; n: number; color: string; selected?: boolean; time?: string }

// hero: a still, chrome-free map with name chips, like the Maps kit cover; used on the home page.
export default function TripMap({ pins, base, onSelect, hero = false }: { pins: Pin[]; base?: { lat: number; lng: number; label: string }; onSelect?: (i: number) => void; hero?: boolean }) {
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
        map.current = hero
          ? L.map(el.current, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, attributionControl: true })
          : L.map(el.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tapTolerance: 20 });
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
        const mk = L.marker([p.lat, p.lng], { icon, title: p.label, keyboard: true, zIndexOffset: p.selected ? 1000 : 0 }).on("click", () => onSelect?.(i)).addTo(m);
        // Selected stop gets a name chip; the others keep the name in the marker title.
        if (p.selected) mk.bindTooltip(p.label, { permanent: true, direction: "auto", offset: [14, 0], className: "rg-chip" });
        pts.push([p.lat, p.lng]);
      });
      // Straight dashed lines show order only; they are not walking or driving routes.
      if (pins.length > 1) {
        const line = pins.map((p) => [p.lat, p.lng] as [number, number]);
        L.polyline(line, { color: "#fff", weight: 8, opacity: 0.9, interactive: false }).addTo(m);
        L.polyline(line, { color: "#1F3D2B", weight: 4, dashArray: "2 9", lineCap: "round", interactive: false }).addTo(m);
      }
      if (pts.length) {
        const wide = el.current.clientWidth >= 768;
        m.fitBounds(L.latLngBounds(pts).pad(hero ? 0.05 : 0.2), hero ? { maxZoom: 15, paddingTopLeft: [wide ? 520 : 24, 40], paddingBottomRight: [wide ? 240 : 150, wide ? 40 : 70] } : { maxZoom: 15 });
      }
      if (hero) {
        // Chips like the kit's name tags; skip any that would overlap one already placed.
        const placed: L.Point[] = [];
        pins.forEach((p) => {
          const pt = m.latLngToContainerPoint([p.lat, p.lng]);
          if (placed.some((q) => Math.abs(q.x - pt.x) < 170 && Math.abs(q.y - pt.y) < 44)) return;
          placed.push(pt);
          const chip = document.createElement("span");
          if (p.time) chip.append(Object.assign(document.createElement("b"), { textContent: p.time }), " ");
          chip.append(p.label);
          L.tooltip({ permanent: true, direction: "right", offset: [14, 0], className: "rg-chip" }).setLatLng([p.lat, p.lng]).setContent(chip).addTo(m);
        });
      }
    })();
    return () => { cancelled = true; };
  }, [pins, base, onSelect, lang, hero]); // eslint-disable-line react-hooks/exhaustive-deps -- t derives from lang

  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);
  if (hero) return <div ref={el} className="rg-map h-full w-full z-0" role="img" aria-label={t("Örnek günün durakları haritada", "The sample day's stops on a map")} />;
  return (
    <div>
      <div ref={el} className="rg-map h-60 md:h-full md:min-h-[480px] w-full rounded-2xl border border-line z-0" role="region" aria-label={t("Rota haritası", "Trip map")} />
      <p className="text-xs text-muted mt-1">{t("Kesikli çizgi yalnızca sırayı gösterir, yol tarifi değildir.", "The dashed line only shows the order, not the actual route.")}</p>
    </div>
  );
}
