// Plain labels and lists, no zod: the browser loads this through lang.ts on every page.
export const ZONES = ["tarihi-yarimada", "beyoglu", "besiktas", "kadikoy-uskudar"] as const;
export type Zone = (typeof ZONES)[number];

export const ZONE_LABEL: Record<Zone, string> = {
  "tarihi-yarimada": "Tarihi Yarımada",
  beyoglu: "Beyoğlu & Galata",
  besiktas: "Beşiktaş & Ortaköy",
  "kadikoy-uskudar": "Kadıköy & Üsküdar",
};

// Starting point used when the user stays in a zone (a central square, not a hotel).
export const ZONE_BASE: Record<Zone, { lat: number; lng: number; label: string }> = {
  "tarihi-yarimada": { lat: 41.0058, lng: 28.9768, label: "Sultanahmet Meydanı" },
  beyoglu: { lat: 41.0256, lng: 28.9741, label: "Şişhane / Galata" },
  besiktas: { lat: 41.0426, lng: 29.0072, label: "Beşiktaş İskelesi" },
  "kadikoy-uskudar": { lat: 40.9906, lng: 29.0236, label: "Kadıköy İskelesi" },
};

export const INTERESTS = ["tarih", "kultur", "sanat", "yemek", "eglence", "doga", "alisveris", "fotograf", "manzara"] as const;
export type Interest = (typeof INTERESTS)[number];

export const INTEREST_LABEL: Record<Interest, string> = {
  tarih: "Tarih",
  kultur: "Kültür",
  sanat: "Sanat",
  yemek: "Yemek",
  eglence: "Eğlence",
  doga: "Doğa ve parklar",
  alisveris: "Alışveriş",
  fotograf: "Fotoğraf",
  manzara: "Manzara",
};

export type DayKey = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";
export const DAY_KEYS: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export type Category =
  | "museum" | "historic" | "mosque" | "park" | "market" | "viewpoint" | "street" | "food" | "cafe" | "entertainment";

export const CATEGORY_LABEL: Record<Category, string> = {
  museum: "Müze",
  historic: "Tarihi yapı",
  mosque: "Cami",
  park: "Park",
  market: "Çarşı",
  viewpoint: "Manzara noktası",
  street: "Cadde / semt",
  food: "Yemek",
  cafe: "Kafe",
  entertainment: "Eğlence",
};
