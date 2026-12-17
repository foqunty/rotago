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
  // The id stays "tam-takvim" (stored on paid orders); since 16.12 it is the group package and the calendar comes with Tam Rota.
  "tam-takvim": {
    name: "Grup Rotası",
    nameEn: "Group Trip",
    priceTRY: 160,
    featuresEn: ["Everything in Full Trip", "A share link: everyone you send it to sees the full plan and can add it to their calendar, no payment or account", "Cost per person"],
    features: ["Tam Rota'daki her şey", "Paylaşım linki: gönderdiğin herkes tam planı görür ve takvimine ekler, ödeme ya da hesap gerekmez", "Kişi başı maliyet"],
  },
};

/** Price grows with the days that actually have stops, never with days asked for: empty days are not sold. */
/** A 2-day (weekend) plan costs 20 TL less: Tam 80, Grup 140 (Sedat 17.12, after Codex/agy review; Codex: 80 not 70, students floor at 40). */
export const PRICE_TIERS = [{ maxDays: 2, addTRY: -20 }, { maxDays: 5, addTRY: 0 }, { maxDays: 10, addTRY: 40 }, { maxDays: 14, addTRY: 80 }] as const;
/** Students (self-declared in the wizard, not verified: Sedat's decision 17.12) pay 40 TL less: Tam 60, Grup 120; the day tiers and the +60 upgrade stay. */
export const STUDENT_OFF_TRY = 40;
/** The student price needs a verified school email (studentEdu), not just the wizard's "Öğrenciyim" box. */
export const studentPrice = (a: { student?: boolean; studentEdu?: boolean }) => a.student === true && a.studentEdu === true;
export function packagePrice(id: PackageId, plannedDays: number, student = false) {
  const tier = PRICE_TIERS.find((x) => plannedDays <= x.maxDays) ?? PRICE_TIERS[PRICE_TIERS.length - 1];
  return PACKAGES[id].priceTRY + tier.addTRY - (student ? STUDENT_OFF_TRY : 0);
}

/** What this trip pays now: upgrading from Tam Rota to the calendar package costs only the difference. */
export function chargeFor(id: PackageId, plannedDays: number, current: PackageId | null, student = false) {
  const full = packagePrice(id, plannedDays, student);
  return current === "tam" && id === "tam-takvim" ? full - packagePrice("tam", plannedDays, student) : full;
}

export const isPackageId = (x: unknown): x is PackageId => x === "tam" || x === "tam-takvim";
export const hasFull = (p: PackageId | null) => p === "tam" || p === "tam-takvim";
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- keeps the call sites' signature
export const hasCalendar = (_p: PackageId | null) => true; // free for every plan since 18.12 (a locked plan exports day 1 only)
export const hasGroup = (p: PackageId | null) => p === "tam-takvim";

/** What paid orders entitle a plan to: the largest payment per package (a duplicate charge doesn't buy a bigger plan). */
export function sumOnePerPackage(orders: { packageId: string; amountTRY: number }[]) {
  // An upgrade is exactly the calendar extra (same in every tier); a full calendar purchase already includes Tam.
  const upgrade = PACKAGES["tam-takvim"].priceTRY - PACKAGES.tam.priceTRY;
  const amounts = (id: string) => orders.filter((o) => o.packageId === id).map((o) => o.amountTRY);
  const tam = Math.max(0, ...amounts("tam"));
  const cal = amounts("tam-takvim"), fullCal = Math.max(0, ...cal.filter((a) => a !== upgrade));
  return Math.max(fullCal, tam + (cal.includes(upgrade) ? upgrade : 0));
}

/** Refund window promised on the paywall and home page (Sedat's decision); requests are refunded by hand in the iyzico panel. */
export const REFUND_DAYS = 14;
