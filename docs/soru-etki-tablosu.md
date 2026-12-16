# Soru → plan etki tablosu (T6)

18 alan İstanbul'da 11, diğer illerde 10 ekranda soruluyor (16.12: "Ne zaman, kaç gün?" ekranı tarih ve gün sayısı olarak ikiye bölündü; indirim ekranı yalnız İstanbul'da ayrı, diğer illerde şehir ekranında). Tarih bir bayram ya da resmî tatile denk gelirse gün sayısı ekranında uyarı çıkar (`src/lib/holidays.ts`, Diyanet 2027 listesi). 7–10. ekranlar "Gerisini atla" ile geçilebilir; kontrol adımı yok, son ekrandaki "Rotamı oluştur" planı hemen kurar. Rota oluşunca cevaplar silinir, yeni rota boş sorularla başlar. Gün sayısı 1–14 (hızlı seçim ya da "2 hafta" gibi serbest yazı, `parseDuration`). "—" olan alanlar zorunlu. Her soru planda ölçülebilir bir şeyi değiştirir. Kod karşılığı `src/lib/engine.ts`. Kanıt: `src/lib/engine.test.ts` içindeki "10 personas give 10 different plans" testi.

| # | Ekran | Soru | Alan | Atlanırsa / varsayılan | Planda neyi değiştirir | Kod |
|---|---|------|------|------|------------------------|-----|
| 1 | 1 | Hangi gün başlıyorsun? | `startDate` | — | Her günün haftanın günü → o gün kapalı olan yer plana girmez; mutlaka görülecek yer kapalıysa uyarı | `weekdayOf`, `openWindow`, `buildDay` |
| 2 | 1 | Kaç gün? | `days` | — | Gün sayısı ve kaç bölgenin gezileceği | `pickZones` |
| 3 | 2 | Kaç kişi? | `people` | 1 | Bilet, yemek, toplu taşıma toplamı × kişi; taksi 4 kişide 1 araç | `priceFor`, `travel` |
| 4 | 2 | Kiminle? | `group` | 1 kişide `solo` | Aile: aile dostu olmayan yerler çıkar; arkadaş: eğlence +1; çift: manzara +1 | `scorePlace`, `buildDay` |
| 5 | 3 | Bütçe (konaklama hariç) | `budgetTRY` | 6.000 TL | Aşılırsa en pahalı ücretli (mutlaka görülecek olmayan) durak çıkarılıp plan yeniden kurulur; düşük bütçede ücretsiz yerlerin puanı artar. Fiyat asla düşürülmez | `generatePlan`, `scorePlace` |
| 6 | 4 | Nerede kalıyorsun? | `stay` | — | Her günün başlangıç noktası, ilk günün bölgesi, o bölgenin ağırlığı +%30. "Bilmiyorum" → en çok gezilen bölge önerilir | `pickZones`, `generateOnce` |
| 7 | 8 | Ulaşım | `transport` | Toplu taşıma | Yürüme sınırını aşan bacaklarda süre ve ücret: toplu taşıma (İstanbulkart) ya da taksi tarifesi | `travel` |
| 8 | 5 | T.C. vatandaşı mısın? | `visitor` | T.C. vatandaşı | Müzede yerli/yabancı tarifesi | `priceFor` |
| 9 | 5 | Öğrenci misin? | `student` | Hayır | Öğrenci fiyatı olan yerlerde o fiyat + tasarruf; öğrenci İstanbulkart ücreti; öğrenci Müzekart fiyatı | `priceFor`, `travel`, Müzekart notu |
| 10 | 5 | Müzekart var mı? | `museumCard` | Hayır | Geçerli yerlerde giriş 0 TL; yoksa Müzekart'ın bu rotada kazandırıp kazandırmadığı hesaplanır | `priceFor`, `generatePlan` |
| 11 | 6 | İlgi alanları | `interests` | — | Her eşleşen ilgi alanı +3 puan → durak seçimi ve bölge sıralaması | `scorePlace` |
| 12 | 7 | Yemek seviyesi | `foodLevel` | Fark etmez (3) | Öğle/akşam yemeği adaylarının fiyat seviyesi sınırı ve yemek tahmini | `findMeal`, `priceFor` |
| 13 | — | (Sorulmuyor) | `vegetarian` | Her zaman hayır | Formdan kaldırıldı; motor alanı hâlâ okuyor ama değer hep `false` | `findMeal` |
| 14 | 7 | Akşam dışarıda mı? | `evening` | Hayır | Akşam yemeğinden sonra açık olduğu doğrulanmış bir eğlence/manzara/cadde durağı | `buildDay` |
| 15 | 8 | Ne kadar yürürsün? | `walking` | Orta | Tek bacakta yürünecek en uzun mesafe (0,8 / 1,5 / 2,5 km) ve günlük sınır (4 / 8 / 14 km); sınır dolunca araç | `travel`, `WALK_*` |
| 16 | 9 | Kaçta başlarsın? | `startTime` | 09:00 | Günün ilk saati; açılıştan önce varılırsa bekleme gösterilir | `buildDay`, `canVisit` |
| 17 | 9 | Tempo | `pace` | Dengeli | Günde 3 / 4 / 5 durak | `PACE_COUNT` |
| 18 | 10 | Mutlaka görmek istediklerin | `mustSee` | Yok | +1000 puan, açık olduğu güne konur; sığmazsa/kapalıysa uyarı | `scorePlace`, `buildDay` |

Sabit İstanbul seçimi soru sayılmadı. Sabit varsayımlar (tahmin): yol = kuş uçuşu × 1,3; yürüme 4,5 km/s; toplu taşıma 18 km/s + 12 dk bekleme; taksi 18 km/s + 6 dk; yemek kişi başı 300 / 650 / 1300 TL (fiyat seviyesine göre, menü fiyatı değil).
