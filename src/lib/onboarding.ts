// Shared by the wizard (client) and /stats (server); a const exported from a "use client" file can't be read on the server.
export const STEP_COUNT = 11; // step ids 0–10
export const LAST_STEP = 9; // the submit screen keeps id 9 (URLs and analytics)
// Screen order (city first). Step ids in URLs and analytics keep their meaning; only the order on screen changed.
export const STEP_ORDER = [3, 0, 10, 1, 2, 4, 5, 6, 7, 8, 9]; // 10 = number of days, split from the date screen (16.12)
export const STEP_NAMES = ["tarih", "kişi", "bütçe", "şehir", "indirimler", "ilgi alanları", "yemek", "ulaşım", "tempo", "son adım", "gün sayısı"];
