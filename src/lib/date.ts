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

const WORD_NUM: Record<string, number> = { bir: 1, iki: 2, "üç": 3, uc: 3, "dört": 4, dort: 4, "beş": 5, bes: 5, "altı": 6, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, a: 1 };

const UNIT = /^(hafta|haftalık|week|weeks|gün|gun|günlük|day|days)$/;
/** "14", "14 gün", "on iki gün", "2 hafta", "bir hafta 3 gün", "10 days", "2 weeks" → days; null if it can't be read. */
export function parseDuration(raw: string): number | null {
  const s = raw.toLocaleLowerCase("tr").trim();
  if (!s || /\d[.,]\d/.test(s)) return null; // "1.5 gün" is not a whole number of days
  if (/\d\s*[-–—]\s*\d/.test(s)) return null; // "3-4 gün" is a range, not 7 days
  if (/^\d+$/.test(s)) return Number(s);
  // Walk the words: consecutive numbers add up ("on iki" = 12) until a unit word applies them.
  let total = 0, hit = false, n = 0;
  for (const w of s.match(/\d+|[a-zçğıöşüâî]+/g) ?? []) {
    if (/^\d+$/.test(w)) n += Number(w);
    else if (WORD_NUM[w] != null) n += WORD_NUM[w];
    else if (UNIT.test(w)) { if (n) { total += /^(hafta|week)/.test(w) ? n * 7 : n; hit = true; } n = 0; }
    else n = 0;
  }
  if (!hit && /^(hafta|bir hafta|a week|week)$/.test(s)) return 7;
  return hit ? total : null;
}
