# 19 — Standartlaştırılmış Rakip Görev Kıyaslaması (Kadıköy 3 Gün Öğrenci Senaryosu)

**Erişim Tarihi:** 15 Aralık 2026 | **Tam 9 Rakip Matrisi:** `competitor-task-benchmark.csv`

**Standart Senaryo:** Kadıköy'de konaklayan, kısıtlı bütçeli, toplu taşımayı (vapur/Marmaray/metro) tercih eden, tarih ve yerel yemek seven, indirim kartlarına (MüzeKart/İstanbulkart) sahip ve az yürümek isteyen 2 üniversite öğrencisinin 3 günlük İstanbul gezisi.

*Metodolojik Şeffaflık:* Hiçbir dokunma sayısı veya görev tamamlama süresi uydurulmamıştır. Tablo yalnızca **doğrudan test edilmiş/belgelenmiş İstanbul sonuçları** (`AITravel.tools`, resmi mağaza dokümanları ve doğrulanmış kullanıcı yorumları) ile **genel belgelenmiş ürün yeteneklerini** ayırır; Kadıköy özelinde test edilmeyen alanlar açıkça `"Test edilmedi"` olarak belirtilmiştir.

## 1. 15 Standart Görev Özeti (Öne Çıkan 4 Rakip ve Lider)

| # | Görev | Wanderlog | Mindtrip | Google Maps | TripShape | En İyi Performans |
|---|---|---|---|---|---|---|
| 1 | 3 günlük Kadıköy merkezli plan oluştur | Kısmi (Ücretsizde 5 YZ msj; 2023 verisi) | Belgelenmiş (Ücretsiz YZ sohbet; Kadıköy test edilmedi) | Kısmi (Ask Maps genel taslak; gün timeline yok) | Belgelenmiş (İstanbul 10g renkli rota; Kadıköy bütçe test edilmedi) | Mindtrip / TripShape (taslak); RotaGo hedefi |
| 2 | Uygun fiyatlı müze bul (1 TL / Öğrenci) | Başarısız (Ayasofya'yı ücretsiz gösterdi) | Zayıf (Yerel 1 TL/öğrenci verisi belgelenmemiş) | Kısmi (Yorumlarda geçebilir, filtre yok) | Test edilmedi | HİÇBİRİ (RotaGo açık boşluğu) |
| 3 | Açılış/kapanış saatlerini doğrula | Kısmi (Hatalı ipucu şikayeti P2-A-005) | Zayıf (Bazı şehirlerde hatalı kapanış) | En İyi (Canlı saatler) | Test edilmedi | Google Maps |
| 4 | Giriş ücretini (Öğrenci/TC) doğrula | Başarısız (Korfu/İstanbul hatalı ücret P2-B-008) | Zayıf (Resmi fiyat eksik) | Kısmi (Sınırlı bilet linki) | Test edilmedi | HİÇBİRİ (RotaGo + muze.gov.tr linki) |
| 5 | Yakında uygun fiyatlı restoran bul | Başarılı (Harita yakını + yorum) | Belgelenmiş (POI + yorum) | En İyi (Canlı fiyat/yorum/fotoğraf) | Belgelenmiş ("Where to eat" v3.0.1) | Google Maps |
| 6 | Tüm günü tek haritada gör | Başarılı (Renkli gün haritası) | Belgelenmiş (Etkileşimli harita) | Kısmi (Kayıtlı liste var, gün sırası yok) | Belgelenmiş (10g renkli harita) | Wanderlog / TripShape |
| 7 | İki aktivitenin sırasını değiştir | Başarılı (Sürükle-bırak; mobilde lag riski) | Kısmi (Sayfa yenilenince bozulma P2-A-049) | Başarısız (Sıralı gün planı yok) | Belgelenmiş (v2.0+ düzenleme) | Wanderlog (Masaüstü) / Tripsy (iOS) |
| 8 | Tek bir aktiviteyi rotayı bozmadan değiştir | Kısmi (Manuel sil+ekle) | Kısmi (Sohbet komutuyla) | Başarısız | Kısmi (Sola kaydır sil + ekle) | HİÇBİRİ (Tek tık swap boşluğu) |
| 9 | Pahalı mekanı çıkarıp ucuz alternatif koy | Manuel (Bütçe kilidi yok) | Sohbette (Fiyat doğrulaması zayıf) | Manuel | Manuel | HİÇBİRİ (RotaGo Bütçe Kilidi) |
| 10 | Toplam gezi bütçesini güncelle | Başarılı (Ücretsiz bütçe aracı) | Zayıf | Başarısız | Test edilmedi | Wanderlog / Stippl |
| 11 | Sıradaki durağa toplu taşıma/yürüyüş başlat | Başarılı (Harici Google/Apple Maps) | Belgelenmiş (Harici harita) | En İyi (Canlı M4/Vapur/Marmaray) | Belgelenmiş (v3.0.1 yerleşik nav) | Google Maps |
| 12 | Planı arkadaşla paylaş (kayıtsız) | Başarılı (Web linki + ortak düzenleme) | Belgelenmiş | Başarılı (Paylaşımlı liste) | Test edilmedi | Wanderlog / Google Maps |
| 13 | Bir mekanı daha sonra için kaydet | Başarılı (Saved Places) | Belgelenmiş | En İyi (Tek dokunuş; ama kaotik P2-B-055) | Belgelenmiş | Google Maps / Wanderlog |
| 14 | Gezi sırasında plana çevrimdışı/hızlı eriş | Pro ($39.99/yıl) — Ücretsizde yok! | Belgelenmiş (v18.1+ çevrimdışı; mobil yavaş P2-A-050) | Kısmi (Çevrimdışı yürüyüş/toplu taşıma yok) | Pro (TripShape+) | Polarsteps / TripIt Free (plan) |
| 15 | Planı PDF veya Takvim olarak dışa aktar | Kısmi / Takvim Pro | Takvim var, PDF yok | Başarısız | Bilinmiyor | Wonderplan (Ücretsiz PDF) / RotaGo hedefi |

## 2. Kritik Boşluk Özeti (RotaGo'nun Net Kazanma Alanları)

15 standart görevin **4'ünde hiçbir mevcut rakip başarılı değil** (`Görev 2: 1 TL/öğrenci müze bulma`, `Görev 4: Öğrenci/TC giriş ücreti doğrulama`, `Görev 8: Rotayı bozmadan tek aktivite değiştirme`, `Görev 9: Pahalı mekanı çıkarıp bütçe kilidiyle ucuz alternatif koyma`). **Google Maps** saat/restoran/canlı navigasyonda lider ama gün planı ve bütçesi yok; **Wanderlog** masaüstü düzenlemede lider ama çevrimdışı ücretli ve İstanbul verisi eski; **TripShape v3.0.1** İstanbul harita/navigasyonda en yakın yerel rakip ama haftalık abonelikli ve bütçe/çift tarife motoru yok.
