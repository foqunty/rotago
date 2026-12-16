import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { parseTcmb } from "./fx";

describe("parseTcmb", () => {
  it("reads the EUR selling rate and the bulletin date", () => {
    const xml = `<Tarih_Date Tarih="16.12.2026" Date="12/16/2026"><Currency Kod="USD" CurrencyCode="USD"><ForexSelling>40.1</ForexSelling></Currency><Currency CrossOrder="9" Kod="EUR" CurrencyCode="EUR"><Unit>1</Unit><ForexBuying>54.8850</ForexBuying><ForexSelling>54.9839</ForexSelling></Currency></Tarih_Date>`;
    expect(parseTcmb(xml)).toEqual({ rate: 54.9839, date: "16.12.2026" });
  });
  it("never borrows the next currency's rate when EUR has none", () =>
    expect(parseTcmb(`<Tarih_Date Tarih="16.12.2026"><Currency CurrencyCode="EUR"><ForexSelling/></Currency><Currency CurrencyCode="GBP"><ForexSelling>62.1</ForexSelling></Currency></Tarih_Date>`)).toBeNull());
  it("returns null for a page without the rate", () => expect(parseTcmb("<html>hata</html>")).toBeNull());
});
