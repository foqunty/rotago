// Shared by the wizard (client) and /stats (server); a const exported from a "use client" file can't be read on the server.
export const STEP_COUNT = 10;
// Screen order (city first). Step ids in URLs and analytics keep their meaning; only the order on screen changed.
export const STEP_ORDER = [3, 0, 1, 2, 4, 5, 6, 7, 8, 9];
export const STEP_NAMES = ["tarih ve gün", "kişi", "bütçe", "şehir", "indirimler", "ilgi alanları", "yemek", "ulaşım", "tempo", "son adım"];
