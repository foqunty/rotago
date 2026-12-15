"use client";
import { appleMapsUrl, directionsUrl, track } from "@/lib/client";

export function DirectionsLinks({ lat, lng, name, placeId, compact = false }: { lat: number; lng: number; name: string; placeId: string; compact?: boolean }) {
  const go = (app: string) => track("external_navigation_launched", { app, place: placeId });
  return (
    <>
      <a className={`btn ${compact ? "btn-ghost !min-h-9 !px-3 !text-sm" : "btn-accent"}`} href={directionsUrl(lat, lng)} target="_blank" rel="noopener noreferrer" onClick={() => go("google")}>
        Yol tarifi al
      </a>
      {!compact && <a className="btn btn-ghost" href={appleMapsUrl(lat, lng, name)} target="_blank" rel="noopener noreferrer" onClick={() => go("apple")}>Apple Haritalar</a>}
    </>
  );
}
