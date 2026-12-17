"use client";

export function sid() {
  let s = localStorage.getItem("rg_sid");
  if (!s) { s = crypto.randomUUID(); localStorage.setItem("rg_sid", s); }
  return s;
}

/** T10 paywall experiment: half of browsers see price per day first, half see the total first. Fixed per browser. */
export const abVariant = (): "A" | "B" => { try { return parseInt(sid().charAt(0), 16) % 2 ? "B" : "A"; } catch { return "A"; } };

export function track(name: string, props?: Record<string, string | number | boolean>) {
  try {
    if (localStorage.getItem("rg_optout") === "1") return; // set by "Verimi sil"
    const body = JSON.stringify({ name, sid: sid(), props: { ab: abVariant(), ...props } });  // a page may pass the variant it actually showed
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch { /* analytics must never break the page */ }
}

export interface Saved { id: string; note: string; savedAt: string; name?: string; district?: string; lat?: number; lng?: number } // name…lng: places outside the İstanbul catalogue carry their own card
const KEY = "rg_saved";
/** "Gittim" marks (tripId:date:placeId → 1), this phone only. Anything but a plain object reads as none. */
export const readDone = (): Record<string, 1> => { try { const v = JSON.parse(localStorage.getItem("rg_done") ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
export const getSaved = (): Saved[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string").map((x) => (typeof x.note === "string" ? x : { ...x, note: "" })) : []; } catch { return []; } }; // an old or broken shape reads as nothing, never crashes a page
/** false when the browser refused the write (private mode, storage full): the caller says so instead of showing it as saved. */
export const setSaved = (s: Saved[]): boolean => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { return false; } window.dispatchEvent(new Event("rg-saved")); return true; };

/** "uskudar" matches "Üsküdar", "Galata kulesi" matches "galata kulesi". */
export const norm = (s: string) =>
  s.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ö/g, "o").replace(/ç/g, "c").replace(/â/g, "a").replace(/î/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "");

export const directionsUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const appleMapsUrl = (lat: number, lng: number, name: string) =>
  `https://maps.apple.com/?daddr=${lat},${lng}&q=${encodeURIComponent(name)}`;
