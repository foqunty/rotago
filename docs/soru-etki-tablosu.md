# Soru → plan etki tablosu (T6)

Her soru planda ölçülebilir bir şeyi değiştirir. Kod karşılığı `src/lib/engine.ts`. Kanıt: `src/lib/engine.test.ts` içindeki "10 personas give 10 different plans" testi.

| # | Soru | Alan | Planda neyi değiştirir | Kod |
|---|------|------|------------------------|-----|
| 1 | Hangi gün başlıyorsun? | `startDate` | Her günün haftanın günü → o gün kapalı olan yer plana girmez; mutlaka görülecek yer kapalıysa uyarı | `weekdayOf`, `openWindow`, `buildDay` |
| 2 | Kaç gün? | `days` | Gün sayısı ve kaç bölgenin gezileceği | `pickZones` |
| 3 | Kaç kişi? | `people` | Bilet, yemek, toplu taşıma toplamı × kişi; taksi 4 kişide 1 araç | `priceFor`, `travel` |
| 4 | Kiminle? | `group` | Aile: aile dostu olmayan yerler çıkar; arkadaş: eğlence +1; çift: manzara +1 | `scorePlace`, `buildDay` |
| 5 | Bütçe (konaklama hariç) | `budgetTRY` | Aşılırsa en pahalı ücretli (mutlaka görülecek olmayan) durak çıkarılıp plan yeniden kurulur; düşük bütçede ücretsiz yerlerin puanı artar. Fiyat asla düşürülmez | `generatePlan`, `scorePlace` |
| 6 | Nerede kalıyorsun? | `stay` | Her günün başlangıç noktası, ilk günün bölgesi, o bölgenin ağırlığı +%30. "Bilmiyorum" → en çok gezilen bölge önerilir | `pickZones`, `generateOnce` |
| 7 | Ulaşım | `transport` | Yürüme sınırını aşan bacaklarda süre ve ücret: toplu taşıma (İstanbulkart) ya da taksi tarifesi | `travel` |
| 8 | T.C. vatandaşı mısın? | `visitor` | Müzede yerli/yabancı tarifesi | `priceFor` |
| 9 | Öğrenci misin? | `student` | Öğrenci fiyatı olan yerlerde o fiyat + tasarruf; öğrenci İstanbulkart ücreti; öğrenci Müzekart fiyatı | `priceFor`, `travel`, Müzekart notu |
| 10 | Müzekart var mı? | `museumCard` | Geçerli yerlerde giriş 0 TL; yoksa Müzekart'ın bu rotada kazandırıp kazandırmadığı hesaplanır | `priceFor`, `generatePlan` |
| 11 | İlgi alanları | `interests` | Her eşleşen ilgi alanı +3 puan → durak seçimi ve bölge sıralaması | `scorePlace` |
| 12 | Yemek seviyesi | `foodLevel` | Öğle/akşam yemeği adaylarının fiyat seviyesi sınırı ve yemek tahmini | `findMeal`, `priceFor` |
| 13 | Vejetaryen mi? | `vegetarian` | Yalnız vejetaryen seçeneği doğrulanmış restoranlar | `findMeal` |
| 14 | Akşam dışarıda mı? | `evening` | Akşam yemeğinden sonra açık olduğu doğrulanmış bir eğlence/manzara/cadde durağı | `buildDay` |
| 15 | Ne kadar yürürsün? | `walking` | Tek bacakta yürünecek en uzun mesafe (0,8 / 1,5 / 2,5 km) ve günlük sınır (4 / 8 / 14 km); sınır dolunca araç | `travel`, `WALK_*` |
| 16 | Kaçta başlarsın? | `startTime` | Günün ilk saati; açılıştan önce varılırsa bekleme gösterilir | `buildDay`, `canVisit` |
| 17 | Tempo | `pace` | Günde 3 / 4 / 5 durak | `PACE_COUNT` |
| 18 | Mutlaka görmek istediklerin | `mustSee` | +1000 puan, açık olduğu güne konur; sığmazsa/kapalıysa uyarı | `scorePlace`, `buildDay` |

Sabit İstanbul seçimi soru sayılmadı. Sabit varsayımlar (tahmin): yol = kuş uçuşu × 1,3; yürüme 4,5 km/s; toplu taşıma 18 km/s + 12 dk bekleme; taksi 18 km/s + 6 dk; yemek kişi başı 300 / 650 / 1300 TL (fiyat seviyesine göre, menü fiyatı değil).
