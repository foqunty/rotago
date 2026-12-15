# 12 — Ücretsiz vs. Ücretli Denge ve Etik Monetizasyon Stratejisi

**Erişim Tarihi:** 15 Aralık 2026 | **Veri Dosyası:** `free-vs-premium-comparison.csv` | **Kanıt Tabanı:** 54 ödeme duvarı + 21 fatura/iptal/iade şikâyeti

## 1. Rakip Monetizasyon Kıyaslaması

| Ürün / Model | İş Modeli | 2026 Fiyatı | Güven Riski |
|---|---|---|---|
| Wanderlog | Freemium (Yıllık Abonelik) | $39.99/yıl (sadece yıllık) | Yüksek (karanlık mod & çevrimdışı kilitli) |
| TripIt | Freemium (Yıllık Abonelik) | $49/yıl (30 gün deneme) | Orta (sessiz yıllık yenileme şikayetleri) |
| Mindtrip | %100 Ücretsiz (Affiliate/Booking) | $0 | Düşük (tüketici için ücretsiz) |
| Polarsteps | Ücretsiz + Plus + Fiziksel Ürün | $0 çekirdek / Plus + Kitap | Çok Düşük (reklamsız ücretsiz övgü alıyor) |
| Tripsy | Freemium (Yıllık / Ömür Boyu) | $39/yıl veya $199-$299 ömür boyu | Orta (TR'de 10.000 TL ömür boyu tepkisi) |
| Stippl | Freemium (Aylık/Yıllık) | €3.99/ay veya €24.99/yıl | Orta-Yüksek (hatalı fatura/çökme şikayeti) |
| Tripomatic | Freemium (Abonelik + IAP) | ~$29.99/yıl (bölgesel) | Orta |
| Komoot | Tek Seferlik Harita + Abonelik | $3.99-$29.99 tek sefer / $59.99/yıl | Yüksek (eski ömür boyu alıcılar tepkili) |
| Piri Guide (TR) | Freemium + Tek Sefer + Abonelik | ₺59.99/tur; ₺99.99/3 plan; ₺249.99/ay | Orta (karmaşık IAP merdiveni) |
| TripShape (TR) | Freemium + Haftalık/Yıllık | ₺79.99-₺149.99/h; ₺799.99-₺1,499.99/y | Orta (haftalık abonelik maliyeti) |
| GeziBilen (TR) | Freemium + Tek Rota + Abonelik | ₺29.99/rota; ₺79.99/ay; ₺299.99/yıl | Düşük-Orta |
| RotaGo MODEL A (Önerilen MVP/NEXA) | 1. Gün Ücretsiz + Tek Seferlik 3 Paket | Ücretsiz (0 TL) | Gezi Kilidi 79 TL (Öğrenci 49 TL) | Grup & Pro Paket 149 TL | Çok Düşük (Sıfır gizli abonelik) |
| RotaGo MODEL B | Ücretsiz Çekirdek Planlama + Gelişmiş Paket | Ücretsiz | Gelişmiş Gezi 99 TL | Yıllık Sık Gezgin 299 TL | Düşük |
| RotaGo MODEL C (Uzun Vadeli Hibrit) | Ücretsiz Seyahat Arkadaşı + Tek Seferlik + Opsiyonel Yıllık | 0 TL | 79 TL/gezi | 299 TL/yıl (sadece yılda 4+ gezi yapanlara) | Çok Düşük |

## 2. Asla Ödeme Duvarına Konulmaması Gereken Özellikler (Güven ve Etik Kırmızı Çizgiler)

Kullanıcı yorumları (`P2-B-003`, `P2-B-013`, `P2-B-027`, `P2-B-029`) şu 6 öğenin kilitlenmesinin kalıcı marka nefreti doğurduğunu kanıtlıyor:
1. **Kullanıcının kendi kaydettiği mekanlara ve geçmiş gezilerine erişim** (`P2-B-013`, `P2-B-027`).
2. **Güvenlik, erişilebilirlik ve doğrulanmış kapanış/saat uyarıları** (kullanıcıyı bilerek kapalı kapıya göndermek etik değildir).
3. **Temel arayüz konforu** (karanlık mod, temel sıralama, silme/geri alma — `P2-B-003`).
4. **Harici navigasyona aktarım ve 1. Gün Bugün Modu** (uygulamanın temel faydası deneyimlenmeden ödeme istenmez).
5. **Kayıtsız salt okunur plan paylaşımı** (viral büyümeyi boğar).
6. **Önceden ücretsiz verilen bir özelliğin sonradan geri alınıp kilitlenmesi** (`Strava`, `Komoot` tepkisi: `P2-B-027`, `P2-B-029`).

## 3. Üç Fiyatlandırma Modelinin Karşılaştırmalı Değerlendirmesi

| Kriter | **Model A (Önerilen MVP & NEXA):** 1. Gün Ücretsiz + Tek Seferlik 3 Paket | **Model B:** Ücretsiz Temel Çok Günlü + Gelişmiş Paket | **Model C (Uzun Vadeli Hibrit):** Ücretsiz Arkadaş + Tek Sefer + Opsiyonel Yıllık |
|---|---|---|---|
| **Aktivasyon & Güven** | Çok Yüksek (Kayıtsız 1. Gün + Tasarruf Özeti) | Yüksek | Çok Yüksek |
| **Dönüşüm Potansiyeli (48s MVP)** | **En Yüksek** (2.+ günler ve PDF/Bütçe Kilidi net kilit açıcı) | Orta (ücretsiz çok günlüde acil yükseltme sebebi zayıf) | Yüksek (uzun vadede LTV en yüksek) |
| **Tutundurma** | Orta-Yüksek (Kayıtlı Mekanlar + Hafta Sonu ücretsiz) | Yüksek | **En Yüksek** |
| **NEXA Uyumluluğu (2–3 Paket + Kilit Açma)** | **%100 Uyumlu** | Kısmen uyumlu | V1.2+ için ideal |
| **Geliştirme Karmaşıklığı** | **Düşük (48 saatte tam uygulanır)** | Orta | Orta-Yüksek |

## 4. Önerilen Etik 3 Paketli Yapı (NEXA & Türkiye Pazarı Uyumlu)

1. **Ücretsiz (0 TL — Kalıcı, Reklamsız):** Kayıtsız 1. Gün tam rota & harita, Bugün Modu, doğrulanmış saat/kapalı gün rozetleri, MüzeKart tasarruf önizlemesi, Kayıtlı Mekanlar, Hafta Sonu 1 günlük mikro-gezi, harici navigasyon aktarımı, kayıtsız paylaşım linki.
2. **Gezi Kilidi — Tek Seferlik 79 TL (Öğrenci / Lansman: 49 TL) *(Yabancı EN Fazı: \$4,99)*:** Tüm günlerin kilidi (2–10 gün), tam **Bütçe Kilidi & Gizli Maliyet Dökümü**, sınırsız **Tek Aktivite Değiştir + B Planı (Yağmur/Gecikme)**, temiz **PDF + Takvim (.ics)** dışa aktarma. **Abonelik yok, otomatik yenileme yok.**
3. **Grup & Pro Gezi Paketi — Tek Seferlik 149 TL (5 kişiye kadar ortak kullanım):** Gezi Kilidi'ndeki her şey + çoklu alternatif versiyon kaydetme + ortak grup oylaması/harcama bölüşümü + sınırsız ekran görüntüsü/link içe aktarma (V1.1+). *(Not: Yılda 4+ gezi yapan sık gezginler için uzun vadede **299 TL/yıl** opsiyonel yıllık pass eklenebilir — ancak yalnızca 7 gün önceden e-posta uyarılı, tek tık iptalli ve tek seferlik seçeneği asla kaldırmadan.)*

## 5. Etik Ödeme Duvarı Zamanlaması ("Önce Değer, Sonra Teklif")

Ödeme duvarı **asla** onboarding ortasında veya 1. Gün görülmeden çıkmaz. Kullanıcı 1. Günü haritada görüp, 1 aktiviteyi bozmadan değiştirip ve *"MüzeKart + 1 TL İBB ile bu gezide tahmini 1.450 TL tasarruf ediyorsun"* özetini okuduktan **sonra**, Gün 2'ye tıkladığında veya PDF indirmek istediğinde tek ve dürüst bir kart görür: *"Abonelik yok. Tek seferlik 79 TL (Öğrenci 49 TL) ile tüm günleri ve PDF'i kalıcı aç."*
