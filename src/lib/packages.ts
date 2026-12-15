import type { PackageId } from "./store";

// Prices are set here on the server only; the browser sends just the package id.
export const PACKAGES: Record<PackageId, { name: string; nameEn: string; priceTRY: number; features: string[]; featuresEn: string[] }> = {
  tam: {
    name: "Tam Rota",
    nameEn: "Full Trip",
    priceTRY: 79,
    featuresEn: ["The plan for every day", "A map for each day", "Detailed budget and student savings", "Printable plan / save as PDF"],
    features: ["Bütün günlerin planı", "Her günün haritası", "Detaylı bütçe ve öğrenci tasarrufu", "Yazdırılabilir / PDF olarak kaydedilebilir plan"],
  },
  "tam-takvim": {
    name: "Tam Rota + Takvim",
    nameEn: "Full Trip + Calendar",
    priceTRY: 99,
    featuresEn: ["Everything in Full Trip", "Add to calendar (.ics): every stop with its time in your phone calendar"],
    features: ["Tam Rota'daki her şey", "Takvime ekleme (.ics): her durak saatiyle telefon takvimine"],
  },
};

export const isPackageId = (x: unknown): x is PackageId => x === "tam" || x === "tam-takvim";
export const hasFull = (p: PackageId | null) => p === "tam" || p === "tam-takvim";
export const hasCalendar = (p: PackageId | null) => p === "tam-takvim";
