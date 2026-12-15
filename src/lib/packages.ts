import type { PackageId } from "./store";

// Prices are set here on the server only; the browser sends just the package id.
export const PACKAGES: Record<PackageId, { name: string; nameEn: string; priceTRY: number; features: string[]; featuresEn: string[] }> = {
  tam: {
    name: "Tam Rota",
    nameEn: "Full Trip",
    priceTRY: 100,
    featuresEn: ["The plan for every day", "A map for each day", "Detailed budget and student savings", "Printable plan / save as PDF"],
    features: ["Bütün günlerin planı", "Her günün haritası", "Detaylı bütçe ve öğrenci tasarrufu", "Yazdırılabilir / PDF olarak kaydedilebilir plan"],
  },
  "tam-takvim": {
    name: "Tam Rota + Takvim",
    nameEn: "Full Trip + Calendar",
    priceTRY: 120,
    featuresEn: ["Everything in Full Trip", "Add to calendar (.ics): every stop with its time in your phone calendar"],
    features: ["Tam Rota'daki her şey", "Takvime ekleme (.ics): her durak saatiyle telefon takvimine"],
  },
};

/** Price grows with the days that actually have stops, never with days asked for: empty days are not sold. */
export const PRICE_TIERS = [{ maxDays: 5, addTRY: 0 }, { maxDays: 10, addTRY: 40 }, { maxDays: 14, addTRY: 80 }] as const;
export function packagePrice(id: PackageId, plannedDays: number) {
  const tier = PRICE_TIERS.find((x) => plannedDays <= x.maxDays) ?? PRICE_TIERS[PRICE_TIERS.length - 1];
  return PACKAGES[id].priceTRY + tier.addTRY;
}

/** What this trip pays now: upgrading from Tam Rota to the calendar package costs only the difference. */
export function chargeFor(id: PackageId, plannedDays: number, current: PackageId | null) {
  const full = packagePrice(id, plannedDays);
  return current === "tam" && id === "tam-takvim" ? full - packagePrice("tam", plannedDays) : full;
}

export const isPackageId = (x: unknown): x is PackageId => x === "tam" || x === "tam-takvim";
export const hasFull = (p: PackageId | null) => p === "tam" || p === "tam-takvim";
export const hasCalendar = (p: PackageId | null) => p === "tam-takvim";

/** What paid orders entitle a plan to: the largest payment per package (a duplicate charge doesn't buy a bigger plan). */
export function sumOnePerPackage(orders: { packageId: string; amountTRY: number }[]) {
  const best = new Map<string, number>();
  for (const o of orders) best.set(o.packageId, Math.max(best.get(o.packageId) ?? 0, o.amountTRY));
  const tam = best.get("tam") ?? 0, cal = best.get("tam-takvim") ?? 0;
  // An upgrade is exactly the calendar extra (same in every tier); a full calendar purchase already includes Tam.
  const upgrade = PACKAGES["tam-takvim"].priceTRY - PACKAGES.tam.priceTRY;
  return cal === upgrade ? tam + cal : Math.max(tam, cal);
}
