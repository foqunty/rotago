# 07 — Onboarding Deneyimi Araştırması ve NEXA Uyumlu 12 Soruluk Akış

**Erişim Tarihi:** 15 Aralık 2026 | **Veri Dosyası:** `onboarding-comparison.csv`

## 1. Yedi Rakibin Onboarding Kıyaslaması (Gözlemlenen vs. Belgelenen)

| Ürün | Kanıt Türü | Adım Sayısı | Kayıt Zamanlaması | Tercih Arayüzü | Ödeme Duvarı Zamanlaması |
|---|---|---|---|---|---|
| Wanderlog | UX Teardown & İnceleme | Sektördeki en uzun akış (kesin sayı Bilinmiyor) | Panel öncesi zorunlu hesap | Çok adımlı anket + arayüz demoları | Onboarding hemen sonrası çok sayfalı ödeme duvarı |
| Mindtrip | Resmi Doküman & App Store | Bilinmiyor | Asistan kurulumu için hesap gerekli | Sohbet / Ses (8 dil) / Link içe aktarma | Yok (%100 ücretsiz) |
| Layla | Doğrudan Gözlem (1 Ara 2026) | Bilinmiyor | "Planlamaya Başla"da anında giriş duvarı | Sohbet + Video keşif | Ara 2026: Ücretsiz (eski: 3 gün deneme / $49.99) |
| Stippl | Resmi Site & App Store | Bilinmiyor | Gezi öncesi ücretsiz kayıt | Destinasyon seçici + YZ prompt formu | YZ günlük plan ve çevrimdışı için Pro |
| Polarsteps | Kayıtlı iOS Teardown (Shotik) | 6 adım (79 sn; 47 uygulama medyanı 48 sn) | Adım 2'de hesap zorunlu | 2 anket sorusu (ad, seyahat durumu) | İlk açılışta yok |
| Tripsy | İnceleme & App Store | Bilinmiyor | iOS'ta manuel giriş serbest | Manuel form / e-posta yönlendirme | Otomasyon özelliklerinde Pro |
| TripShape | Resmi App Store / Play | Bilinmiyor | Kamuya açık belgelenmemiş | Şehir/tarih + Fotoğraf kaydırma (swipe) kartları | TripShape+ (₺79.99-₺149.99/hafta) |
| RotaGo (Önerilen NEXA Akışı) | Tasarım Önerisi | 12 soru (4 kompakt görsel adım, 8 çekirdek + 4 atlanabilir) | SIFIR kayıt duvarı (1. Gün açık; kaydetme/ödeme anında kayıt) | Tek dokunuşlu görsel kartlar + kaydırıcı + semt seçici | 1. Gün tam değer + Tasarruf Raporu görüldükten sonra (yumuşak) |

*Not: Polarsteps'in 6 adım / 79 saniye ölçümü Shotik'in Eylül 2026 kayıtlı iOS incelemesine dayanır ([Shotik](https://shotik.app/teardowns/polarsteps)). Diğer rakiplerin kamuya açık olmayan tamamlama süreleri ve dönüşüm oranları uydurulmamıştır.*

## 2. Etkileşim Desenleri Karşılaştırması

- **Ekran başı tek soru:** Düşük bilişsel yük ama 12+ soruda "bitmiyor" hissi (`P2-A-012`).
- **Ekran başı 2–3 gruplu görsel kart (Önerilen):** 12 soruyu **4 kompakt görsel adıma** indirir; her adımda ilerleme çubuğu net görünür ve 45–60 saniyede tamamlanır.
- **Sohbet (Chat) onboarding:** Güçlü ama ilk kez gelen kullanıcıda "ne yazacağımı bilemiyorum" boş sayfa sendromu yaratır.
- **Fotoğraf kaydırma (TripShape):** Eğlenceli ve düşük sürtünmeli, ancak bütçe/kapalı gün/yürüme kapasitesi gibi somut kısıtları tek başına yakalayamaz.
- **Kayıtsız-Öncelikli (Guest-First) + Aşamalı Profilleme:** En yüksek aktivasyon desenidir (`P2-B-085`, `P2-B-090`). Kullanıcı 1. Günü ve Tasarruf Özetini gördükten sonra kaydetmek veya tam planı açmak istediğinde tek tık Google/E-posta ile hesabını bağlar.

## 3. NEXA Uyumlu Optimize 12 Soruluk RotaGo Onboarding Akışı

NEXA'nın **10–20 anlamlı soru** şartını sıkıcı bir ankete dönüştürmeden karşılamak için **4 Görsel Adım / 12 Soru** (8 zorunlu çekirdek + 4 akıllı varsayılanlı atlanabilir) önerilir:

| Adım | # | Soru | Hangi Kararı Değiştirir? | Zorunlu / Opsiyonel | Görsel Bileşen | Ön-Doldurma (Prefill) |
|---|---|---|---|---|---|---|
| **Adım 1: Temel Çerçeve** | 1 | Destinasyon | Veri tabanı ve harita kapsamı | Zorunlu | Kilitli rozet: **İstanbul** (MVP) | `İstanbul` ön-seçili |
| | 2 | Tarihler ve Süre | **Kapalı gün kuralları** (Salı Topkapı, Pzt Dolmabahçe, Cuma Ayasofya) + gün sayısı | Zorunlu | Kompakt takvim + hızlı çip (`2g`, `3g`, `4g`, `Hafta Sonu`) | `Yaklaşan Cuma–Pazar (3 gün)` |
| | 3 | Kiminle Gidiyorsun & Kişi Sayısı | Tempo, mekan tipi, grup maliyeti | Zorunlu | İkonlu kartlar (`Solo`, `Çift`, `Arkadaş`, `Aile`) + sayaç | `2 kişi / Arkadaş` |
| **Adım 2: Maliyet & Statü Kalkanı** | 4 | Ziyaretçi Statüsü | **Üçlü tarife motoru** (Öğrenci / TC Vatandaşı / Yabancı) | Zorunlu | 3 büyük kontrastlı kart | `Öğrenci` / `TC` hızlı seçim |
| | 5 | MüzeKart / İstanbulkart Durumu | Otomatik **MüzeKart başa baş ROI** ve ulaşım maliyeti | Zorunlu | Çoklu seçim anahtarı (`MüzeKart Var`, `Alabilirim`, `İstanbulkart Var`) | `İstanbulkart Var` |
| | 6 | Günlük Kişi Başı Bütçe | **Bütçe Kilidi** limiti, Kent Lokantası vs. restoran seçimi | Zorunlu | 3 hazır kademe + TL kaydırıcı | `750 TL / gün (Ekonomik)` |
| **Adım 3: Konum & Ritim** | 7 | Konaklama / Başlangıç Semti | **Semt kümeleme**, Boğaz geçişi ve vapur/Marmaray rotası | Zorunlu | Popüler semt çipleri (`Kadıköy`, `Sultanahmet`, `Taksim/Karaköy`, `Beşiktaş`, `Diğer`) | `Kadıköy` önerisi |
| | 8 | Tempo ve Başlangıç Saati | Günlük durak sayısı (3–6) ve sabah ilk durak saati | Zorunlu | 3 görsel tempo kartı (`Sakin 10:00`, `Dengeli 09:30`, `Yoğun 08:30`) | `Dengeli (09:30)` |
| | 9 | Yürüme Kapasitesi & Ulaşım | Günlük km sınırı, dik yokuş uyarısı, toplu taşıma ağırlığı | Opsiyonel (Atlanabilir) | Kaydırıcı (`Az <5 km`, `Orta 5–10 km`, `Çok 10+ km`) + Toplu Taşıma/Vapur önceliği | `Orta + Toplu Taşıma` |
| **Adım 4: Zevk & Kişiselleştirme** | 10 | İlgi Alanları (En fazla 3–4) | POI puanlama ağırlıkları ve **"Neden bu mekan?"** gerekçesi | Opsiyonel (Atlanabilir) | Görsel etiket çipleri (`Tarih`, `Yerel Yemek`, `Boğaz/Manzara`, `Sanat`, `Gizli Semtler`, `Kahve`) | `Tarih + Yerel Yemek` |
| | 11 | Turistik vs. Yerel Denge & Beslenme | İkonik yerler vs. yerel esnaf/hidden gems; vejetaryen/ekonomik yemek | Opsiyonel (Atlanabilir) | İki uçlu kaydırıcı + hızlı diyet çipleri | `Dengeli (%50/%50)` |
| | 12 | Mutlaka Görmek İstediğin 1–2 Yer | Planın kilitli (pinned) çekirdek durakları | Opsiyonel (Atlanabilir) | İstanbul kısıtlı hızlı arama / popüler çipler | Boş (isteğe bağlı) |

*UX Kuralları:* Her adımda **Geri** düğmesi yanıtları korur; Adım 4'te **"Akıllı Varsayılanlarla Hemen Planla"** kısayolu bulunur; yükleme ekranı deterministik doğrulama adımlarını canlı metinle gösterir ("Salı kapanışları kontrol ediliyor...", "MüzeKart tasarrufu hesaplanıyor...").
