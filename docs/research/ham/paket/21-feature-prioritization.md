# 21 — Özellik Puanlama ve Önceliklendirme Matrisi (100 Puanlık Faz 2 Çerçevesi)

**Erişim Tarihi:** 15 Aralık 2026 | **Tam Veri Seti:** `feature-scoring-v2.csv` (42 fırsat) | **Not:** Tüm puanlar kanıta dayalı *analitik tahminlerdir*; YZ özelliklerine otomatik ek puan verilmemiştir.

**Puanlama Ağırlıkları:** Doğrulanmış Talep (20) + Sorun Ciddiyeti (15) + Kullanılabilirlik (10) + Tutundurma (15) + Rekabet Farklılaşması (10) + Monetizasyon (10) + 48s MVP Yapılabilirliği (10) + Veri Güvenilirliği & Maliyet (5) + Demo Etkisi (5) = **100 Puan**.

## 1. En Yüksek Puanlı 15 Fırsat

| Sıra | Kod | Özellik Fırsatı | T(20) | C(15) | K(10) | Tu(15) | F(10) | M(10) | MVP(10) | Toplam | Karar |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | O05 | Kayıtsız 1. Gün Tam Önizleme + Şeffaf Tek Seferlik Gezi Kilidi | 19 | 14 | 9 | 10 | 8 | 10 | 10 | **89** | 48 SAAT MVP ÇEKİRDEK |
| 2 | O01 | Doğrulanmış Gerçeklik Kalkanı (Saat/Kapalı Gün/Kaynak Rozeti) | 19 | 15 | 8 | 10 | 9 | 6 | 10 | **87** | 48 SAAT MVP ÇEKİRDEK |
| 3 | O03 | Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav) | 18 | 14 | 10 | 14 | 7 | 5 | 9 | **86** | 48 SAAT MVP ÇEKİRDEK |
| 4 | O02 | Çift Tarife & MüzeKart / İBB 1 TL Tasarruf Hesaplayıcı | 17 | 13 | 7 | 9 | 10 | 9 | 10 | **85** | 48 SAAT MVP ÇEKİRDEK |
| 5 | O04 | Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al (Undo) | 18 | 13 | 10 | 11 | 8 | 7 | 8 | **84** | 48 SAAT MVP ÇEKİRDEK |
| 6 | O16 | Ekran Görüntüsünden (OCR) & TikTok/URL'den Mekan İçe Aktarma | 18 | 12 | 8 | 14 | 8 | 8 | 5 | **82** | V1.1 (1. AY — EN GÜÇLÜ BÜYÜME) |
| 7 | O08 | Bütçe Kilidi & Gizli Maliyet Dedektörü (İstanbulkart/Vapur/Harem) | 17 | 12 | 7 | 9 | 9 | 9 | 8 | **81** | 48 SAAT MVP ÇEKİRDEK |
| 8 | O12 | Hafif B Planı (Yağmur, Yorgunluk, 2 Saat Geç Başlama Kurtarıcı) | 15 | 11 | 8 | 11 | 9 | 8 | 8 | **79** | 48 SAAT MVP (Hafif) |
| 9 | O06 | Zıplamayan Alt Çekmeceli Mobil Harita + Renkli Numaralı Günler | 17 | 12 | 10 | 11 | 6 | 4 | 9 | **77** | 48 SAAT MVP ÇEKİRDEK |
| 10 | O11 | Kayıtlı Mekanlar ("Neden Kaydettim?" Notu & Semt Filtreli) | 17 | 11 | 8 | 15 | 6 | 3 | 9 | **77** | 48 SAAT MVP / V1.0 |
| 11 | O15 | Hafta Sonu İstanbul / Yarım Günlük Mikro-Gezi Modu | 15 | 10 | 7 | 15 | 9 | 5 | 7 | **77** | V1.1 (1. AY) |
| 12 | O32 | Semt Bazlı "Turist Tuzağı Kalkanı" ve Yerel Esnaf/Kent Lokantası | 15 | 10 | 7 | 11 | 9 | 7 | 9 | **77** | 48 SAAT MVP / V1.1 |
| 13 | O14 | Kayıtsız Mobil Web Linki ile Plan Paylaşımı | 17 | 11 | 9 | 12 | 5 | 4 | 10 | **76** | 48 SAAT MVP ÇEKİRDEK |
| 14 | O09 | 12 Soruluk Akıllı/Atlanabilir Görsel Onboarding (NEXA Uyumlu) | 16 | 11 | 10 | 8 | 6 | 5 | 10 | **75** | 48 SAAT MVP ÇEKİRDEK |
| 15 | O26 | Seçmeli Aktivite Etiketleme & Hafif Grup Oylaması (Kayıtsız) | 15 | 11 | 8 | 12 | 8 | 9 | 4 | **75** | V1.2 (2. AY) |

## 2. Sekiz Ayrı İlk-10 Sıralaması

### 1) Kalıcı Olarak Ücretsiz Kalması Gereken İlk 10 Özellik
1. **O01 — Doğrulanmış Gerçeklik Kalkanı (Saat/Kapalı Gün/Kaynak Rozeti)** (Toplam: 87/100)
2. **O03 — Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav)** (Toplam: 86/100)
3. **O06 — Zıplamayan Alt Çekmeceli Mobil Harita + Renkli Numaralı Günler** (Toplam: 77/100)
4. **O11 — Kayıtlı Mekanlar ("Neden Kaydettim?" Notu & Semt Filtreli)** (Toplam: 77/100)
5. **O15 — Hafta Sonu İstanbul / Yarım Günlük Mikro-Gezi Modu** (Toplam: 77/100)
6. **O14 — Kayıtsız Mobil Web Linki ile Plan Paylaşımı** (Toplam: 76/100)
7. **O09 — 12 Soruluk Akıllı/Atlanabilir Görsel Onboarding (NEXA Uyumlu)** (Toplam: 75/100)
8. **O10 — Şeffaf Öneri Gerekçesi ("Neden Bu Mekan?") + Beğen/Reddet** (Toplam: 74/100)
9. **O17 — PWA Çevrimdışı Bugün Modu & Yerel Plan Önbelleği** (Toplam: 74/100)
10. **O07 — Tek Dokunuşla Çoklu Harici Navigasyon (Google/Apple/Citymapper)** (Toplam: 73/100)

### 2) Ödeme Yapılmaya Değer İlk 10 Özellik
1. **O34 — Yabancı Turist İngilizce Fazı ($4.99 Tek Seferlik İstanbul Pass)** (Toplam: 74/100)
2. **O02 — Çift Tarife & MüzeKart / İBB 1 TL Tasarruf Hesaplayıcı** (Toplam: 85/100)
3. **O08 — Bütçe Kilidi & Gizli Maliyet Dedektörü (İstanbulkart/Vapur/Harem)** (Toplam: 81/100)
4. **O26 — Seçmeli Aktivite Etiketleme & Hafif Grup Oylaması (Kayıtsız)** (Toplam: 75/100)
5. **O13 — Temiz Yazdırılabilir PDF + Tek Tıkla Takvim (.ics) Dışa Aktarma** (Toplam: 73/100)
6. **O16 — Ekran Görüntüsünden (OCR) & TikTok/URL'den Mekan İçe Aktarma** (Toplam: 82/100)
7. **O12 — Hafif B Planı (Yağmur, Yorgunluk, 2 Saat Geç Başlama Kurtarıcı)** (Toplam: 79/100)
8. **O37 — What-If Canlı Bütçe/Tempo Kaydırıcısı** (Toplam: 72/100)
9. **O04 — Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al (Undo)** (Toplam: 84/100)
10. **O32 — Semt Bazlı "Turist Tuzağı Kalkanı" ve Yerel Esnaf/Kent Lokantası** (Toplam: 77/100)

### 3) Kullanılabilirliği En Çok İyileştiren İlk 10 Özellik
1. **O03 — Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav)** (Toplam: 86/100)
2. **O04 — Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al (Undo)** (Toplam: 84/100)
3. **O06 — Zıplamayan Alt Çekmeceli Mobil Harita + Renkli Numaralı Günler** (Toplam: 77/100)
4. **O09 — 12 Soruluk Akıllı/Atlanabilir Görsel Onboarding (NEXA Uyumlu)** (Toplam: 75/100)
5. **O23 — Core Web Vitals Uyumlu Hafif Mimari (LCP <= 2.5s, INP <= 200ms)** (Toplam: 71/100)
6. **O24 — Sürükle-Bırak ve Tek Dokunuş ↑/↓ Gün İçi & Günler Arası Taşıma** (Toplam: 69/100)
7. **O05 — Kayıtsız 1. Gün Tam Önizleme + Şeffaf Tek Seferlik Gezi Kilidi** (Toplam: 89/100)
8. **O14 — Kayıtsız Mobil Web Linki ile Plan Paylaşımı** (Toplam: 76/100)
9. **O07 — Tek Dokunuşla Çoklu Harici Navigasyon (Google/Apple/Citymapper)** (Toplam: 73/100)
10. **O31 — Kalıcı Seyahat Profili (Tempo, Bütçe, MüzeKart, Beslenme)** (Toplam: 68/100)

### 4) Tutundurmayı En Çok Artıran İlk 10 Özellik
1. **O11 — Kayıtlı Mekanlar ("Neden Kaydettim?" Notu & Semt Filtreli)** (Toplam: 77/100)
2. **O15 — Hafta Sonu İstanbul / Yarım Günlük Mikro-Gezi Modu** (Toplam: 77/100)
3. **O03 — Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav)** (Toplam: 86/100)
4. **O16 — Ekran Görüntüsünden (OCR) & TikTok/URL'den Mekan İçe Aktarma** (Toplam: 82/100)
5. **O20 — Kişisel Gezi Haritası, Semt İstatistikleri & Tasarruf Kumbarası** (Toplam: 70/100)
6. **O30 — Geçen Geziden Kalanlar & Tek Tıkla Şablon Kopyalama** (Toplam: 66/100)
7. **O14 — Kayıtsız Mobil Web Linki ile Plan Paylaşımı** (Toplam: 76/100)
8. **O26 — Seçmeli Aktivite Etiketleme & Hafif Grup Oylaması (Kayıtsız)** (Toplam: 75/100)
9. **O31 — Kalıcı Seyahat Profili (Tempo, Bütçe, MüzeKart, Beslenme)** (Toplam: 68/100)
10. **O04 — Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al (Undo)** (Toplam: 84/100)

### 5) Harita ve Navigasyon Deneyimini İyileştiren Öncelikli Özellikler
1. **O03 — Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav)** (Toplam: 86/100)
2. **O06 — Zıplamayan Alt Çekmeceli Mobil Harita + Renkli Numaralı Günler** (Toplam: 77/100)
3. **O17 — PWA Çevrimdışı Bugün Modu & Yerel Plan Önbelleği** (Toplam: 74/100)
4. **O07 — Tek Dokunuşla Çoklu Harici Navigasyon (Google/Apple/Citymapper)** (Toplam: 73/100)
5. **O19 — OpenRouteService Yürüyüş Mesafesi & İstanbul Yokuş/Eğim Uyarısı** (Toplam: 71/100)
6. **O35 — Tekerlekli Sandalye / Bebek Arabası / Az Yürüme Dostu Rota Modu** (Toplam: 66/100)
7. **O21 — Şehir/Semt Kısıtlı, Türkçe Karakter Duyarsız Hızlı Mekan Arama** (Toplam: 65/100)
8. **O18 — MapLibre GL JS + Kendi Barındırılan İstanbul PMTiles Vektör Harita** (Toplam: 64/100)

### 6) En Güçlü Farklılaşma Fırsatları (İlk 10)
1. **O02 — Çift Tarife & MüzeKart / İBB 1 TL Tasarruf Hesaplayıcı** (Toplam: 85/100)
2. **O01 — Doğrulanmış Gerçeklik Kalkanı (Saat/Kapalı Gün/Kaynak Rozeti)** (Toplam: 87/100)
3. **O08 — Bütçe Kilidi & Gizli Maliyet Dedektörü (İstanbulkart/Vapur/Harem)** (Toplam: 81/100)
4. **O12 — Hafif B Planı (Yağmur, Yorgunluk, 2 Saat Geç Başlama Kurtarıcı)** (Toplam: 79/100)
5. **O15 — Hafta Sonu İstanbul / Yarım Günlük Mikro-Gezi Modu** (Toplam: 77/100)
6. **O32 — Semt Bazlı "Turist Tuzağı Kalkanı" ve Yerel Esnaf/Kent Lokantası** (Toplam: 77/100)
7. **O29 — İstanbul Resmi Tatil, Cuma Namazı & Etkinlik Çakışma Uyarıları** (Toplam: 73/100)
8. **O19 — OpenRouteService Yürüyüş Mesafesi & İstanbul Yokuş/Eğim Uyarısı** (Toplam: 71/100)
9. **O35 — Tekerlekli Sandalye / Bebek Arabası / Az Yürüme Dostu Rota Modu** (Toplam: 66/100)
10. **O05 — Kayıtsız 1. Gün Tam Önizleme + Şeffaf Tek Seferlik Gezi Kilidi** (Toplam: 89/100)

### 7) 48 Saatlik MVP İçin İlk 10 Özellik
1. **O05 — Kayıtsız 1. Gün Tam Önizleme + Şeffaf Tek Seferlik Gezi Kilidi** (Toplam: 89/100)
2. **O01 — Doğrulanmış Gerçeklik Kalkanı (Saat/Kapalı Gün/Kaynak Rozeti)** (Toplam: 87/100)
3. **O03 — Tek Elli "Bugün Modu" (Sıradaki Durak + Kalan Süre + Harici Nav)** (Toplam: 86/100)
4. **O02 — Çift Tarife & MüzeKart / İBB 1 TL Tasarruf Hesaplayıcı** (Toplam: 85/100)
5. **O04 — Rotayı Bozmadan Tek Aktivite Değiştir + Kilitle + Geri Al (Undo)** (Toplam: 84/100)
6. **O08 — Bütçe Kilidi & Gizli Maliyet Dedektörü (İstanbulkart/Vapur/Harem)** (Toplam: 81/100)
7. **O12 — Hafif B Planı (Yağmur, Yorgunluk, 2 Saat Geç Başlama Kurtarıcı)** (Toplam: 79/100)
8. **O06 — Zıplamayan Alt Çekmeceli Mobil Harita + Renkli Numaralı Günler** (Toplam: 77/100)
9. **O11 — Kayıtlı Mekanlar ("Neden Kaydettim?" Notu & Semt Filtreli)** (Toplam: 77/100)
10. **O32 — Semt Bazlı "Turist Tuzağı Kalkanı" ve Yerel Esnaf/Kent Lokantası** (Toplam: 77/100)

### 8) Kaçınılacak veya Ertelenecek Özellikler
1. **O42 — İzinsiz Instagram/Google Maps Scraping Altyapısı** (44/100 — ASLA YAPMA (OCR KULLAN))
2. **O39 — Özel İstanbul Çok Modlu OTP2 Toplu Taşıma Motoru** (35/100 — KAÇIN / ERTELE)
3. **O40 — Uçak / Otel Rezervasyon Entegrasyonu (OTA)** (35/100 — ERTELE (V2+))
4. **O38 — Uygulama İçi Canlı Turn-by-Turn Navigasyon** (31/100 — KAÇIN / ERTELE)
5. **O41 — Sosyal Ağ / Seyahat Arkadaşı Eşleştirme & Streak Oyunlaştırması** (22/100 — ASLA YAPMA)
6. **Çok şehirli/uluslararası genişleme (MVP'de):** İstanbul doğruluğunu kanıtlamadan 81 ile dağılmak kaliteyi bozar.
7. **Sürekli arka plan GPS takibi (Web'de):** Mobil tarayıcıda çalışmaz ve pil/gizlilik krizine yol açar.
8. **Karmaşık sosyal akış / herkese açık profil duvarı:** Gezginler gürültülü sosyal medyadan kaçıyor (`P2-B-101`).
9. **Karanlık mod veya çevrimdışı temel erişimi ödeme duvarına almak:** Wanderlog'da yoğun tepki aldı (`P2-B-003`, `P2-B-013`).
10. **Zorunlu yıllık otomatik yenilenen abonelik:** Seyrek gezginlerde en yüksek iade ve 1 yıldız kaynağı (`P2-B-001`–`B-022`).

## 3. Çoklu Sıralamalarda Ortak Çıkan "Süper Çekirdek" Özellikler

**O03 (Bugün Modu)**, **O01 (Doğrulanmış Gerçeklik Kalkanı)**, **O04 (Tek Aktivite Değiştir + Kilitle + Undo)**, **O05 (Kayıtsız 1. Gün + Tek Seferlik Kilit)** ve **O02 (Çift Tarife & MüzeKart ROI)** en az 4 farklı İlk-10 listesinde birden yer alarak RotaGo'nun tartışmasız çekirdeğini oluşturur.
