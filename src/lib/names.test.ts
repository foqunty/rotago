import { test, expect } from "vitest";
import { isNamedSight } from "./province-plan";
test("names", () => {
  for (const n of ["Çocuk Parkı", "Sunset view point", "Sunset Viewpoint", "nuestro sunset", "Վան Քաղաքամեջ", "Şok Market", "Manzara Bakış Açısı"]) expect([n, isNamedSight(n)]).toEqual([n, false]);
  for (const n of ["Isırlık Tabiat Parkı", "Ganita Sahil Manzarası", "Eski Van", "Göreme Millî Parkı", "Zeugma Mozaik Müzesi", "Çifte Minareli Medrese"]) expect([n, isNamedSight(n)]).toEqual([n, true]);
});
test("shops are not stops", () => {
  for (const n of ["İstiklal Simit Fırını", "Doğa Fırını", "Kervan Kuruyemiş", "Akkuş Ekmek", "Tenis Kortu"]) expect([n, isNamedSight(n)]).toEqual([n, false]);
});
