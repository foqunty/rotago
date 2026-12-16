import "server-only";

/** Euro → TL from the Central Bank's daily bulletin (TCMB, official), for foreign-visitor tickets priced only in euros. */
export type Fx = { rate: number; date: string };

/** TCMB today.xml: the EUR forex selling rate and the bulletin date, or null if the file doesn't have them. */
export function parseTcmb(xml: string): Fx | null {
  const eur = xml.match(/CurrencyCode="EUR">([\s\S]*?)<\/Currency>/)?.[1] ?? ""; // inside the EUR block only, never the next currency
  const rate = Number(eur.match(/<ForexSelling>([\d.]+)<\/ForexSelling>/)?.[1]);
  const date = xml.match(/Tarih="(\d{2}\.\d{2}\.\d{4})"/)?.[1];
  return rate > 0 && date ? { rate, date } : null;
}

let last: (Fx & { at: number }) | null = null;
/** Cached for 6 hours; when TCMB can't be reached, the last good rate or null (then euro prices stay out of the TL total, as before). */
export async function eurTry(): Promise<Fx | null> {
  if (last && Date.now() - last.at < 6 * 3_600_000) return last;
  try {
    const r = await fetch("https://www.tcmb.gov.tr/kurlar/today.xml", { signal: AbortSignal.timeout(4000), cache: "no-store" });
    const fx = r.ok ? parseTcmb(await r.text()) : null;
    if (fx) last = { ...fx, at: Date.now() };
  } catch { /* offline or slow: keep the last rate */ }
  return last && Date.now() - last.at < 48 * 3_600_000 ? last : null; // a rate older than two days is not shown
}
