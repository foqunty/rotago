import EN from "../data/places-en.json"; // relative: vitest has no @ alias

type Field = "description" | "season" | "studentCondition";
/** The place text in the chosen language; English falls back to Turkish where no translation exists. Returns the text and its language (for lang=""). */
export function placeText(lang: string, id: string, field: Field, tr: string): { text: string; lang: "tr" | "en" } {
  const en = lang === "en" ? (EN as Record<string, Partial<Record<Field, string>>>)[id]?.[field] : undefined;
  return en ? { text: en, lang: "en" } : { text: tr, lang: "tr" };
}
