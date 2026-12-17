import { test, expect, describe, it } from "vitest";
import { isNamedSight } from "./province-plan";
test("names", () => {
  for (const n of ["Çocuk Parkı", "Sunset view point", "Sunset Viewpoint", "nuestro sunset", "Վան Քաղաքամեջ", "Şok Market", "Manzara Bakış Açısı"]) expect([n, isNamedSight(n)]).toEqual([n, false]);
  for (const n of ["Isırlık Tabiat Parkı", "Ganita Sahil Manzarası", "Eski Van", "Göreme Millî Parkı", "Zeugma Mozaik Müzesi", "Çifte Minareli Medrese"]) expect([n, isNamedSight(n)]).toEqual([n, true]);
});
test("shops are not stops", () => {
  for (const n of ["İstiklal Simit Fırını", "Doğa Fırını", "Kervan Kuruyemiş", "Akkuş Ekmek", "Tenis Kortu"]) expect([n, isNamedSight(n)]).toEqual([n, false]);
});

describe("isNamedSight: both case foldings (agy review 18.12)", () => {
  it("keeps all-caps Turkish names with İ", () => {
    for (const n of ["MİS PİKNİK", "PİRİ REİS", "ESKİ KİLİSE"]) expect(isNamedSight(n), n).toBe(true);
  });
  it("drops ASCII all-caps junk and numbered statues", () => {
    for (const n of ["INTERNET CAFE", "PLAYSTATION SALONU", "ATATÜRK HEYKELİ 1"]) expect(isNamedSight(n), n).toBe(false);
  });
});

describe("isNamedSight: yufka shops are no stop (live Gaziantep 18.12)", () => {
  it("drops them", () => { for (const n of ["Mirac Yufka", "Badısabah Yufkacısı"]) expect(isNamedSight(n), n).toBe(false); });
});

describe("isNamedSight: bare type names from the 18.12 tag widening", () => {
  it("drops them, keeps named ones", () => {
    for (const n of ["Mağara", "Ice Cave", "Kilise", "Buhar Çıkışı"]) expect(isNamedSight(n), n).toBe(false);
    for (const n of ["Çır Şelalesi", "Sofular Cave", "Arak Manastırı"]) expect(isNamedSight(n), n).toBe(true);
  });
});
