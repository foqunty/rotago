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
