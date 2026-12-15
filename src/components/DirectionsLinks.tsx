"use client";
import { appleMapsUrl, directionsUrl, track } from "@/lib/client";
import { useT } from "./LangProvider";

export function DirectionsLinks({ lat, lng, name, placeId, compact = false }: { lat: number; lng: number; name: string; placeId: string; compact?: boolean }) {
  const t = useT();
  const go = (app: string) => track("external_navigation_launched", { app, place: placeId });
  return (
    <>
      <a className={`btn ${compact ? "btn-ghost !min-h-9 !px-3 !text-sm" : "btn-accent"}`} href={directionsUrl(lat, lng)} target="_blank" rel="noopener noreferrer" onClick={() => go("google")}>
        {t("Yol tarifi al", "Get directions")}
      </a>
      {!compact && <a className="btn btn-ghost" href={appleMapsUrl(lat, lng, name)} target="_blank" rel="noopener noreferrer" onClick={() => go("apple")}>{t("Apple Haritalar", "Apple Maps")}</a>}
    </>
  );
}
