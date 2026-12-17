// Provinces with at least one state museum whose official muze.gov.tr page says "MüzeKart geçerlidir" (checked 2026-12-17).
// The wizard asks about Müzekart only here: elsewhere the answer would change nothing in the plan.
// museum-card.test.ts keeps this list in step with src/data/official-sites.json.
export const MUSEUM_CARD_PROVINCES: readonly string[] = ["Adıyaman", "Afyonkarahisar", "Aksaray", "Amasya", "Ankara", "Antalya", "Aydın", "Balıkesir", "Bartın", "Batman", "Bolu", "Burdur", "Bursa", "Denizli", "Diyarbakır", "Edirne", "Erzurum", "Eskişehir", "Gaziantep", "Hatay", "Kars", "Kayseri", "Malatya", "Manisa", "Mardin", "Muğla", "Nevşehir", "Niğde", "Osmaniye", "Sinop", "Sivas", "Trabzon", "Tunceli", "Van", "Zonguldak", "Çanakkale", "Çorum", "İstanbul", "İzmir", "Şanlıurfa"];
