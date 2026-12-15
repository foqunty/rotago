/** "25122026" → "25/12/2026": digits only, slashes added as you type. */
export const maskDate = (raw: string) => raw.replace(/\D/g, "").slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2");

/** "25/12/2026" → "2026-12-25", or null if it is not a real calendar date. */
export function parseDate(masked: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(masked);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const dt = new Date(Date.UTC(+yyyy, +mm - 1, +dd));
  return dt.getUTCDate() === +dd && dt.getUTCMonth() === +mm - 1 ? `${yyyy}-${mm}-${dd}` : null;
}

const WORD_NUM: Record<string, number> = { bir: 1, iki: 2, "üç": 3, uc: 3, "dört": 4, dort: 4, "beş": 5, bes: 5, "altı": 6, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, one: 1, two: 2, three: 3, four: 4, five: 5, a: 1 };

/** "14", "14 gün", "2 hafta", "bir hafta 3 gün", "10 days", "2 weeks" → days; null if it can't be read. */
export function parseDuration(raw: string): number | null {
  const s = raw.toLocaleLowerCase("tr").trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return Number(s);
  let total = 0, hit = false;
  for (const m of s.matchAll(/(\d+|[a-zçğıöşü]+)\s*(hafta|haftalık|week|weeks|gün|gun|günlük|day|days)/g)) {
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : WORD_NUM[m[1]];
    if (!n) continue;
    total += /^(hafta|week)/.test(m[2]) ? n * 7 : n; hit = true;
  }
  if (!hit && /^(hafta|bir hafta|a week|week)$/.test(s)) return 7;
  return hit ? total : null;
}
