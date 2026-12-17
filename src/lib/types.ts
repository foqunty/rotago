import { PROVINCES } from "./provinces";
import { z } from "zod";
import { ZONES, INTERESTS, type Zone, type DayKey, type Category, type Interest } from "./labels";
export * from "./labels";

export interface Place {
  id: string;
  name: string;
  category: Category;
  zone: Zone;
  district: string;
  address: string | null;
  lat: number;
  lng: number;
  coordSource?: string;
  description: string;
  interests: Interest[];
  indoor: boolean;
  familyFriendly: boolean;
  vegetarian?: boolean | null;
  priceLevel?: 1 | 2 | 3 | null;
  visitMinutes: number;
  hours: null | ({
    [K in DayKey]?: [string, string] | null;
  } & {
    lastEntryMinutesBeforeClose?: number | null;
    season?: string | null;
    /** Closures: fixed dates as MM-DD (01-01) and movable holidays as "ramazan-1", "kurban-2" (dates in engine.ts). */
    closedOn?: string[];
    source: string;
    checkedAt: string;
  });
  price: null | {
    free: boolean;
    adultLocalTRY: number | null;
    adultForeignTRY: number | null;
    adultForeignEUR?: number | null;
    studentTRY: number | null;
    studentCondition?: string | null;
    /** Student price for visitors from abroad, when the venue lists one (İstanbul Modern). */
    studentForeignTRY?: number | null;
    /** Weekday on which every student gets in free (Pera: Wednesday). */
    studentFreeDay?: DayKey | null;
    museumCardValid: boolean | null;
    /** Mandatory transport to reach the place (Kız Kulesi boat), per person, TRY. */
    accessTRY?: number | null;
    source: string;
    checkedAt: string;
  };
  website: string | null;
  phone: string | null;
  notes?: string;
}

export interface Fares {
  istanbulkartFullTRY: number | null;
  istanbulkartStudentTRY: number | null;
  fareSource: string | null;
  fareCheckedAt?: string;
  fareNotes?: string;
  taxi: { openingTRY: number | null; perKmTRY: number | null; minimumTRY: number | null; source: string | null; checkedAt?: string; notes?: string };
  museumCard: { priceTRY: number | null; studentPriceTRY: number | null; source: string | null; notes?: string };
}

export const AnswersSchema = z.object({
  city: z.enum(PROVINCES).optional(), // missing = İstanbul (all older trips)
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((s) => { const d = new Date(s + "T12:00:00Z"); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; }, "Geçersiz tarih"), // "2026-13-01" must be a 400, not a crash
  days: z.number().int().min(1).max(14),
  people: z.number().int().min(1).max(12),
  group: z.enum(["solo", "friends", "couple", "family"]),
  budgetTRY: z.number().int().min(1).max(1_000_000), // konaklama hariç, tüm grup için
  stay: z.union([z.enum(ZONES), z.literal("unknown")]),
  transport: z.enum(["public", "taxi", "car"]), // car: own or rented; fuel and parking unknown, never priced
  visitor: z.enum(["local", "foreign"]),
  student: z.boolean(),
  studentEdu: z.boolean().optional(), // set by the server only (school email code checked), never taken from the request
  museumCard: z.boolean(),
  interests: z.array(z.enum(INTERESTS)).min(1).max(INTERESTS.length),
  foodLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  vegetarian: z.boolean(),
  evening: z.boolean(),
  walking: z.enum(["low", "medium", "high"]),
  startTime: z.enum(["08:00", "09:00", "10:00", "11:00"]),
  pace: z.enum(["relaxed", "normal", "packed"]),
  mustSee: z.array(z.string().max(80)).max(6), // İstanbul: catalog ids; other provinces: saved OSM ids (osm-node-…), checked by the routes
  base: z.object({ lat: z.number().min(35.8).max(42.2), lng: z.number().min(25.6).max(44.9), name: z.string().trim().min(1).max(80) }).optional(), // where they stay: days start here
  skip: z.array(z.string().max(80)).max(10).optional(), // stops the user swapped out
  skipSteps: z.array(z.number().int().min(0).max(10)).max(10).optional(), // skip length after each swap, so undo takes back a whole swap; set by the server only
  edits: z.number().int().min(0).max(1000).optional(), // "Cevaplarını değiştir" count; set by the server only
});
export type Answers = z.infer<typeof AnswersSchema>;

export type CostStatus = "dogrulandi" | "tahmin" | "bilinmiyor";

export interface PlanItem {
  kind: "visit" | "meal" | "evening";
  placeId: string;
  name: string;
  zone: Zone;
  lat: number;
  lng: number;
  start: string; // HH:MM
  end: string;
  travel: { mode: "walk" | "public" | "taxi" | "car"; minutes: number; km: number; costTotal: number | null };
  cost: { perPerson: number | null; total: number | null; status: CostStatus; savingsTotal: number; note: string };
  hoursVerified: boolean;
  hoursSource?: string; // official page the hours were checked on (missing on plans made before this field)
  hoursCheckedAt?: string;
  flags: string[];
  reason: string;
  category?: string; // the place's category in province plans (missing in İstanbul and older plans): a café is no ticketed visit
}

export interface PlanDay {
  index: number;
  date: string;
  weekday: DayKey;
  zone: Zone;
  items: PlanItem[];
  walkedKm: number;
  warnings: string[];
}

export interface Plan {
  days: PlanDay[];
  base: { lat: number; lng: number; label: string; zone: Zone; recommended: boolean };
  totals: {
    budgetTRY: number;
    verifiedTRY: number;
    estimatedTRY: number;
    unknownCount: number;
    savingsTRY: number;
    transportTRY: number | null; // null: rides with unknown fares (province plans)
    overBudget: boolean;
  };
  adjustments: string[];
  museumCardNote: string | null;
}
