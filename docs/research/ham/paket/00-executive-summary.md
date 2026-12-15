# 00 — Yönetici Özeti (RotaGo Faz 2: Ürün Keşfi, UX, Tutundurma ve Monetizasyon)

**Erişim ve Referans Tarihi:** 15 Aralık 2026 | **Kapsam:** 48 Rakip (5 Kategori), 339 Doğrulanmış Kullanıcı Yorumu (203 Yeni + 136 Denetlenmiş Faz 1), 210 Benzersiz Kaynak URL, 42 Puanlanmış Fırsat, 27 Tutundurma Mekanizması

## 1. Faz 1'den Faz 2'ye Büyük Stratejik Kırılma

Faz 1 araştırması ağırlıklı olarak abonelik şikâyetleri, yapay zekâ halüsinasyonları ve İstanbul'a özgü yerel fiyat/MüzeKart boşluğuna odaklanmıştı. Faz 2'de **tüm müşteri deneyimi** (keşif, onboarding, harita, plan düzenleme, seyahat sırası "Bugün Modu", seyahat sonrası tutundurma, performans ve dolaylı araçlar) 11 platformdan toplanan **339 doğrulanmış yorum** (257 sorun bildiren yorumda toplam **331 sorun bahsi**) üzerinden yeniden incelendiğinde üç kritik gerçek ortaya çıktı:

1. **En Büyük Sorun Artık Sadece Abonelik Değil — Kullanılabilirlik, Yavaşlık ve Arayüz Şişkinliği #1 Sıraya Yükseldi:** Genişletilmiş 339 yorumluk veri setinde **Arayüz Karmaşıklığı / Yavaşlık ve Çökme (59 bahis, 16 ürün)**, Abonelik/Erken Ödeme Duvarı'nı (54 bahis, 14 ürün) ve YZ Halüsinasyonlarını (37 bahis, 15 ürün) geride bırakarak birincil kullanıcı kaybı nedeni oldu. Gezginler "kokpit gibi" karmaşık planlayıcılardan, 30 günlük gezide donan mobil uygulamalardan ve liste kaydırırken zıplayan haritalardan kaçıp Google Maps + Notlar'a dönüyor.
2. **RotaGo Sadece "Rota Üretici" Kalırsa Gezi Sırasında Terk Edilir:** Mindtrip (`P2-A-050`), Wanderlog (`P2-B-091`) ve Visit A City (`P2-A-069`) kullanıcıları planı yapsalar bile gezi sırasında uygulamayı kapatıp Google Maps'e geçiyor. Bunun nedeni tek elli **"Bugün Modu"**, harici navigasyona tek dokunuş aktarım ve çevrimdışı önbellek eksikliği.
3. **Öğrenciler Tek Başına Yeterli Gelir Motoru Değil — Büyüme Kamasıdır:** Faz 1'in "birincil hedef kitle üniversite öğrencileri" varsayımı Faz 2'de eleştirel olarak revize edildi. Öğrenciler düşük ödeme gücü nedeniyle **en güçlü viral yayılım ve ücretsiz kullanım kaması** (49 TL öğrenci paketi); ancak asıl ödeme dönüşümü ve birim ekonomi **genç çiftler / 24–35 yaş arkadaş grupları (79–149 TL)** ve 2. fazda **bütçe odaklı yabancı turistlerden (\$4,99)** gelecektir.

## 2. Faz 1 Denetiminin Kritik Bulguları

Faz 1 veri setinin programatik denetimi şu düzeltmeleri zorunlu kıldı (detaylar `01-previous-research-audit.md`):
- **Matematiksel ve Sınıflandırma Hatası Düzeltildi:** Faz 1'de şikâyet/karışık paydası `n=93` raporlanmıştı; oysa `Negatif (67) + Karışık (23) = 90`'dır. Üç `Pozitif` kayıt (`R005`, `R080`, `R082`) sorun kategorisine atanmış, buna karşın `R052` (paylaşımlı plan hatası) ve `R125` (Piri Guide pil tüketimi) `POSITIVE_ONLY` olarak yanlış etiketlenmişti. Faz 2'de tümü düzeltildi.
- **Yazar Tekilliği Şeffaflaştırıldı:** Faz 1'de `r/travelwithAI OP` (3 satır) ve `u/boyuan-dong` (2 satır) aynı yazarın çoklu ürün değerlendirmeleri olarak yer alıyordu; 136 ürün değerlendirmesi en fazla **133 benzersiz yazara** aittir.
- **NEXA Şartı Uyumsuzluğu Giderildi:** Faz 1'in "7 soru + tek ücretli paket" önerisi, NEXA'nın **10–20 anlamlı onboarding sorusu** ve **2–3 fiyat paketi** şartıyla çelişiyordu. Faz 2'de bu çelişki **4 kompakt görsel adımda 12 soru (8 çekirdek + 4 atlanabilir akıllı varsayılan)** ve **3 şeffaf aboneliksiz paket (Ücretsiz / 79 TL Gezi Kilidi [Öğrenci 49 TL] / 149 TL Grup & Pro)** ile çözüldü.
- **Güncellenen Pazar Gerçeği:** Yerel rakip **TripShape v3.0.1 (4 Kasım 2026)** yerleşik turn-by-turn navigasyon, 10 günlük renkli harita ve çevrimdışı rota ekledi ([App Store TR](https://apps.apple.com/tr/app/tripshape-ai-travel-planning/id6752625096)). **Trip Planner AI** artık doğrudan **Layla.ai** hunisine yönleniyor ([tripplanner.ai](https://tripplanner.ai/)). **Foursquare City Guide** tamamen kapandı ([foursquare.com](https://foursquare.com/city-guide-sunset/)).

## 3. En Yüksek Puanlı 5 Stratejik Öncelik (100 Puanlık Faz 2 Çerçevesi)

| Sıra | Kod | Fırsat | Toplam Puan | MVP Kararı |
|---|---|---|---|---|
| 1 | O05 | Kayıtsız 1. Gün Tam Önizleme + Şeffaf Tek Seferlik Gezi Kilidi | 89/100 | 48 Saat MVP Çekirdek |
| 2 | O01 | Doğrulanmış Gerçeklik Kalkanı (Saat/Kapalı Gün/Kaynak Rozeti) | 87/100 | 48 Saat MVP Çekirdek |
| 3 | O03 | Tek Elli "Bugün Modu" (Sıradaki Durak + Harici Nav) | 86/100 | 48 Saat MVP Çekirdek |
| 4 | O02 | Çift Tarife & MüzeKart / İBB 1 TL Tasarruf Hesaplayıcı | 85/100 | 48 Saat MVP Çekirdek |
| 5 | O04 | Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al | 84/100 | 48 Saat MVP Çekirdek |

*(Not: Tüm puanlar Faz 2 analitik tahminidir; gerekçeler `21-feature-prioritization.md` ve `feature-scoring-v2.csv` içinde sunulmuştur.)*

## 4. Net Karar: RotaGo Ne Olmalı?

RotaGo yalnızca tek kullanımlık bir "YZ rota üreticisi" olmamalı; **kayıtsız 1. gün önizlemesiyle güven kazanan, doğrulanmış İstanbul saat/tarife kalkanıyla karar verdiren, tek elli "Bugün Modu" ve harici navigasyon aktarımıyla gezi sırasında hayatta kalan, "Neden Kaydettim?" notlu Kayıtlı Mekanlar + Hafta Sonu İstanbul moduyla geziler arasında da açılan hafif bir mobil-öncelikli seyahat arkadaşı** olarak konumlanmalıdır.
