import { describe, expect, it } from "vitest";
import { fold } from "./ics";

describe("ICS line folding", () => {
  it("keeps every physical line within 75 octets and unfolds back to the original", () => {
    const line = "DESCRIPTION:Yol tarifi: Şişli Çırağan Sarayı Ğ ü ö — " + "ğ".repeat(80) + " https://www.google.com/maps/dir/?api=1&destination=41.0,28.9";
    const folded = fold(line);
    for (const l of folded.split("\r\n")) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(line);
    expect(fold("SUMMARY:kısa")).toBe("SUMMARY:kısa");
  });
});
