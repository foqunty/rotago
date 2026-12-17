// What people want to do, mapped to OpenStreetMap tags. Durations and price levels are our estimates, shown as "tahmin".
export type Group = "food" | "fun" | "outdoor" | "culture" | "stay";
export type Who = "solo" | "friends" | "couple" | "family" | "group";
export interface Category {
  key: string; group: Group; tr: string; en: string;
  osm: string[];        // Overpass selectors, e.g. ["amenity"="cafe"]
  minutes: number;      // typical visit length (estimate)
  cost: 0 | 1 | 2 | 3;  // 0 free … 3 pricey (estimate)
  fits: Who[];          // who it suits best; used to rank, never to hide
}

export const CATEGORIES: Category[] = [
  // Yemek ve içecek
  { key: "restaurant", group: "food", tr: "Restoran", en: "Restaurant", osm: ['["amenity"="restaurant"]'], minutes: 75, cost: 2, fits: ["couple", "family", "friends", "group"] },
  { key: "breakfast", group: "food", tr: "Kahvaltı", en: "Breakfast", osm: ['["amenity"~"^(restaurant|cafe)$"]["cuisine"~"breakfast"]'], minutes: 75, cost: 2, fits: ["friends", "couple", "family"] },
  { key: "burger", group: "food", tr: "Hamburger", en: "Burgers", osm: ['["amenity"~"^(restaurant|fast_food)$"]["cuisine"~"burger"]'], minutes: 45, cost: 1, fits: ["friends", "solo", "group"] },
  { key: "pizza", group: "food", tr: "Pizza", en: "Pizza", osm: ['["amenity"~"^(restaurant|fast_food)$"]["cuisine"~"pizza"]'], minutes: 50, cost: 1, fits: ["friends", "family", "group"] },
  { key: "local", group: "food", tr: "Yöresel / geleneksel", en: "Local & traditional", osm: ['["amenity"="restaurant"]["cuisine"~"turkish|kebab|regional|local|pide|lahmacun|kofte|meyhane"]'], minutes: 75, cost: 2, fits: ["family", "couple", "friends", "group", "solo"] },
  { key: "international", group: "food", tr: "Dünya mutfağı", en: "International", osm: ['["amenity"="restaurant"]["cuisine"~"italian|japanese|sushi|chinese|asian|mexican|indian|thai|french|korean"]'], minutes: 75, cost: 2, fits: ["couple", "friends"] },
  { key: "cafe", group: "food", tr: "Kahve", en: "Coffee", osm: ['["amenity"="cafe"]'], minutes: 45, cost: 1, fits: ["solo", "couple", "friends"] },
  { key: "dessert", group: "food", tr: "Tatlı / dondurma", en: "Dessert & ice cream", osm: ['["shop"~"^(pastry|confectionery)$"]', '["amenity"="ice_cream"]'], minutes: 30, cost: 1, fits: ["couple", "family", "friends"] },
  { key: "streetfood", group: "food", tr: "Sokak lezzeti / fast food", en: "Street & fast food", osm: ['["amenity"="fast_food"]'], minutes: 30, cost: 1, fits: ["solo", "friends", "group"] },
  // Eğlence
  { key: "bowling", group: "fun", tr: "Bowling", en: "Bowling", osm: ['["leisure"="bowling_alley"]', '["sport"="10pin"]'], minutes: 90, cost: 2, fits: ["friends", "group", "family", "couple"] },
  { key: "karting", group: "fun", tr: "Go-kart", en: "Go-kart", osm: ['["sport"="karting"]'], minutes: 60, cost: 3, fits: ["friends", "group"] },
  { key: "billiards", group: "fun", tr: "Bilardo", en: "Billiards", osm: ['["sport"="billiards"]', '["leisure"="billiards"]'], minutes: 60, cost: 1, fits: ["friends", "group"] },
  { key: "cinema", group: "fun", tr: "Sinema", en: "Cinema", osm: ['["amenity"="cinema"]'], minutes: 150, cost: 2, fits: ["couple", "friends", "family", "solo"] },
  { key: "theatre", group: "fun", tr: "Tiyatro", en: "Theatre", osm: ['["amenity"="theatre"]'], minutes: 150, cost: 2, fits: ["couple", "friends", "solo"] },
  { key: "escape", group: "fun", tr: "Kaçış oyunu", en: "Escape room", osm: ['["leisure"="escape_game"]'], minutes: 75, cost: 2, fits: ["friends", "group", "couple"] },
  { key: "arcade", group: "fun", tr: "Oyun salonu / PlayStation", en: "Arcade & gaming", osm: ['["leisure"="amusement_arcade"]', '["amenity"="internet_cafe"]'], minutes: 90, cost: 1, fits: ["friends", "group", "solo"] },
  { key: "themepark", group: "fun", tr: "Tema / lunapark", en: "Theme park", osm: ['["tourism"="theme_park"]', '["leisure"="water_park"]'], minutes: 180, cost: 3, fits: ["family", "friends", "group"] },
  { key: "livemusic", group: "fun", tr: "Canlı müzik mekânı", en: "Live music venue", osm: ['["amenity"="music_venue"]'], minutes: 120, cost: 2, fits: ["friends", "couple", "group"] },
  { key: "mall", group: "fun", tr: "Alışveriş merkezi", en: "Shopping mall", osm: ['["shop"="mall"]'], minutes: 90, cost: 1, fits: ["family", "friends", "couple", "solo"] },
  { key: "sports", group: "fun", tr: "Spor (halı saha, tırmanış…)", en: "Sports", osm: ['["leisure"="sports_centre"]', '["leisure"="pitch"]["name"]'], minutes: 90, cost: 1, fits: ["friends", "group", "solo"] },
  // Doğa ve keşif
  { key: "park", group: "outdoor", tr: "Park", en: "Park", osm: ['["leisure"="park"]'], minutes: 45, cost: 0, fits: ["family", "couple", "solo", "friends"] },
  { key: "beach", group: "outdoor", tr: "Plaj", en: "Beach", osm: ['["natural"="beach"]'], minutes: 120, cost: 0, fits: ["friends", "family", "couple", "group"] },
  { key: "viewpoint", group: "outdoor", tr: "Manzara noktası", en: "Viewpoint", osm: ['["tourism"="viewpoint"]'], minutes: 25, cost: 0, fits: ["couple", "solo", "friends"] },
  { key: "picnic", group: "outdoor", tr: "Piknik alanı", en: "Picnic area", osm: ['["tourism"="picnic_site"]'], minutes: 120, cost: 0, fits: ["family", "friends", "group"] },
  { key: "lake", group: "outdoor", tr: "Göl", en: "Lake", osm: ['["natural"="water"]["water"="lake"]["name"]'], minutes: 60, cost: 0, fits: ["couple", "family", "friends"] },
  { key: "camping", group: "outdoor", tr: "Kamp alanı", en: "Campsite", osm: ['["tourism"="camp_site"]'], minutes: 240, cost: 1, fits: ["friends", "family", "group"] },
  { key: "nature", group: "outdoor", tr: "Doğa / mesire", en: "Nature area", osm: ['["leisure"="nature_reserve"]', '["boundary"="national_park"]', '["waterway"="waterfall"]', '["natural"~"^(waterfall|cave_entrance|hot_spring)$"]'], minutes: 120, cost: 0, fits: ["family", "friends", "couple", "solo"] },
  // Kültür (isteğe bağlı: seçilmezse plana girmez)
  { key: "museum", group: "culture", tr: "Müze", en: "Museum", osm: ['["tourism"="museum"]'], minutes: 90, cost: 1, fits: ["solo", "couple", "family"] },
  { key: "historic", group: "culture", tr: "Tarihi yer", en: "Historic site", osm: ['["historic"~"^(castle|monument|ruins|archaeological_site|fort|city_gate|tower|tomb|caravanserai|bridge|church|monastery)$"]'], minutes: 45, cost: 0, fits: ["solo", "couple", "family"] },
  { key: "gallery", group: "culture", tr: "Sanat galerisi", en: "Art gallery", osm: ['["tourism"="gallery"]'], minutes: 45, cost: 0, fits: ["solo", "couple"] },
  { key: "culturecentre", group: "culture", tr: "Kültür merkezi", en: "Cultural centre", osm: ['["amenity"="arts_centre"]'], minutes: 90, cost: 1, fits: ["solo", "couple", "friends"] },
  { key: "worship", group: "culture", tr: "İbadet yeri", en: "Place of worship", osm: ['["amenity"="place_of_worship"]["historic"]', '["amenity"="place_of_worship"]["wikidata"]'], minutes: 30, cost: 0, fits: ["solo", "couple", "family"] },
  // Konaklama
  { key: "hotel", group: "stay", tr: "Otel", en: "Hotel", osm: ['["tourism"="hotel"]'], minutes: 0, cost: 2, fits: ["couple", "family", "solo", "friends", "group"] },
  { key: "hostel", group: "stay", tr: "Hostel", en: "Hostel", osm: ['["tourism"="hostel"]'], minutes: 0, cost: 1, fits: ["solo", "friends"] },
  { key: "apartment", group: "stay", tr: "Apart / pansiyon", en: "Apartment & guesthouse", osm: ['["tourism"~"^(apartment|guest_house)$"]'], minutes: 0, cost: 1, fits: ["family", "friends", "group"] },
];

// Asked for in the brief but not reliably in OpenStreetMap; we say so instead of showing guesses.
export const NO_DATA = { tr: "Konser, festival, stand-up, atölye ve VR deneyimi için güvenilir ücretsiz veri kaynağı yok; bu kategoriler şimdilik gösterilmiyor.", en: "Concerts, festivals, stand-up, workshops and VR have no reliable free data source yet, so they aren’t shown." };

export const GROUPS: { key: Group; tr: string; en: string }[] = [
  { key: "food", tr: "Yemek & kahve", en: "Food & coffee" },
  { key: "fun", tr: "Eğlence", en: "Fun" },
  { key: "outdoor", tr: "Doğa & keşif", en: "Outdoors" },
  { key: "culture", tr: "Kültür", en: "Culture" },
  { key: "stay", tr: "Konaklama", en: "Stay" },
];

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]));
export const category = (key: string) => BY_KEY.get(key);
export const isCategory = (key: unknown): key is string => typeof key === "string" && BY_KEY.has(key);

/** Does an OSM element's tag set match one Overpass selector like ["amenity"~"^(cafe)$"]["cuisine"]? */
export function matches(tags: Record<string, string>, selector: string): boolean {
  for (const m of selector.matchAll(/\["([^"]+)"(?:(=|~)"([^"]*)")?\]/g)) {
    const [, k, op, v] = m;
    const val = tags[k];
    if (val === undefined) return false;
    if (op === "=" && val !== v) return false;
    if (op === "~" && !new RegExp(v, "i").test(val)) return false;
  }
  return true;
}
/** A real http(s) web address: no "user@host" e-mail typed into the website tag, host must have a dot. */
export const safeWebsite = (u?: string | null) => { try { const x = new URL(u ?? ""); return /^https?:$/.test(x.protocol) && !x.username && !x.password && x.hostname.includes(".") ? x.href : null; } catch { return null; } };
/** Every category (of the ones asked for) that this element belongs to. */
export const categorizeAll = (tags: Record<string, string>, keys: string[]) => keys.filter((k) => BY_KEY.get(k)!.osm.some((s) => matches(tags, s)));
/** First category (of the ones asked for) that this element belongs to. */
export const categorize = (tags: Record<string, string>, keys: string[]) =>
  keys.find((k) => BY_KEY.get(k)!.osm.some((s) => matches(tags, s)));
