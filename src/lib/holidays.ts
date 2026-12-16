// Movable religious holidays: Diyanet "2027 Dini Günler Listesi" (vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154, checked 2026-12-16).
// shortcut: only 2027 is listed; add the next year's dates from the same page every December.
export const MOVABLE: Record<string, string> = {
  "2027-03-09": "ramazan-1", "2027-03-10": "ramazan-2", "2027-03-11": "ramazan-3",
  "2027-05-16": "kurban-1", "2027-05-17": "kurban-2", "2027-05-18": "kurban-3", "2027-05-19": "kurban-4",
};
// Official public holidays (2429 sayılı Kanun), fixed dates.
const FIXED: Record<string, [string, string]> = {
  "01-01": ["Yılbaşı", "New Year’s Day"], "04-23": ["23 Nisan", "23 April"], "05-01": ["1 Mayıs", "1 May"], "05-19": ["19 Mayıs", "19 May"],
  "07-15": ["15 Temmuz", "15 July"], "08-30": ["30 Ağustos", "30 August"], "10-29": ["29 Ekim", "29 October"],
};

/** Holiday names (tr, en) falling inside a trip, first day included. Dates as YYYY-MM-DD. */
export function holidaysIn(start: string, days: number): [string, string][] {
  const out = new Map<string, [string, string]>();
  if (Number.isNaN(Date.parse(start + "T12:00:00Z"))) return []; // a broken draft date ("2027-13-01") must not crash the step
  for (let i = 0; i < days; i++) {
    const d = new Date(start + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10), m = MOVABLE[iso];
    if (m) out.set(m.split("-")[0], m.startsWith("ramazan") ? ["Ramazan Bayramı", "Eid al-Fitr"] : ["Kurban Bayramı", "Eid al-Adha"]);
    else if (FIXED[iso.slice(5)]) out.set(iso.slice(5), FIXED[iso.slice(5)]);
  }
  return [...out.values()];
}
