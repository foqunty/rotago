import type { PackageId } from "./store";

// Prices are set here on the server only; the browser sends just the package id.
export const PACKAGES: Record<PackageId, { name: string; priceTRY: number; features: string[] }> = {
  tam: {
    name: "Tam Rota",
    priceTRY: 79,
    features: ["Bütün günlerin planı", "Her günün haritası", "Detaylı bütçe ve öğrenci tasarrufu", "Yazdırılabilir / PDF olarak kaydedilebilir plan"],
  },
  "tam-takvim": {
    name: "Tam Rota + Takvim",
    priceTRY: 99,
    features: ["Tam Rota'daki her şey", "Takvime ekleme (.ics): her durak saatiyle telefon takvimine"],
  },
};

export const isPackageId = (x: unknown): x is PackageId => x === "tam" || x === "tam-takvim";
export const hasFull = (p: PackageId | null) => p === "tam" || p === "tam-takvim";
export const hasCalendar = (p: PackageId | null) => p === "tam-takvim";
