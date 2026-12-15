# 16 — Arama, Sosyal Medyadan İçe Aktarma ve Keşif Araştırması

**Erişim Tarihi:** 15 Aralık 2026 | **Kanıt Tabanı:** 11 sosyal medya içe aktarma + 9 uygulama parçalanması + 8 arama/keşif şikâyeti

## 1. Temel Hipotez Testi: "Çoklu Platformdan Kayıtları Tek Plana Toplamak, Genel YZ Rota Üretiminden Güçlü mü?"

**Karar: Evet — özellikle V1.1 tutundurma ve büyüme aşamasında ÇOK DAHA GÜÇLÜ bir ürün fırsatıdır.**
- Reddit `r/SmartTravelHacks`, `r/AI_travel_tips` ve `r/travelblog` verileri (`P2-B-057`–`P2-B-074`) gezginlerin mekanları zaten Instagram Reels, TikTok ve arkadaş tavsiyelerinden bulduğunu, ancak bu kayıtların haritasız ve kategorisiz klasörlerde yok olduğunu kanıtlıyor (*"when I finally start planning a trip, my saved folder is basically useless"* — `P2-B-057`).
- Mindtrip (*Start Anywhere*), Wanderlog (*Import from Anywhere*), Tabi (`P2-B-058`), Tint (`P2-B-070`) ve Wingman (`P2-B-073`) bu dalgayı doğruluyor.
- **RotaGo'nun Farkı:** Sosyal medyadan gelen mekanlar genellikle abartılı, kapalı günü unutulmuş veya şehirde ters uçlardadır (`P2-B-069`). RotaGo, kullanıcının ekran görüntüsüyle attığı mekanı yalnızca haritaya koymakla kalmaz; **gerçeklik kontrolünden (saat/kapalı gün/tarife) geçirip doğru güne ve semte yerleştirir.**

## 2. İçe Aktarma Yöntemlerinin Yasal ve Teknik Fizibilitesi (15 Aralık 2026)

| İçe Aktarma Yöntemi | Yasal / API Durumu (Doğrulanmış) | Teknik Risk | RotaGo Kararı |
|---|---|---|---|
| **Ekran Görüntüsü Yükleme (OCR / Vision)** | **%100 Yasal ve ToS-uyumlu.** Kullanıcı kendi ekran görüntüsünü yükler; mekan adı çıkarılıp RotaGo'nun açık POI veritabanında (Overture/Foursquare/OSM) eşleştirilir. | Çok Düşük | **V1.1 BİRİNCİL YÖNTEM** |
| **TikTok Linki** | Resmi kimlik doğrulamasız oEmbed (`tiktok.com/oembed?url=...`) herkese açık videolarda yasal; özel/küçük yaş hesapları desteklemez. | Düşük | **V1.1 DESTEKLEYİCİ** |
| **Paylaşılan Web URL (Blog/Haber)** | Standart OpenGraph (`og:title`, `og:description`) + `robots.txt` ve SSRF korumasıyla yasal. | Düşük | **V1.1 DESTEKLEYİCİ** |
| **Google Maps Linki** | URL'den koordinat/mekan adı parse edip **kendi açık POI veritabanında** eşleştirmek yasal; ancak Google sayfalarını kazımak veya Google Places verisini OSM haritasında saklamak **YASAK** ([Google ToS 3.2.3](https://cloud.google.com/maps-platform/terms)). | Orta (ToS disiplini şart) | **V1.2 (Yalnızca URL Parse)** |
| **Instagram Linki Scraping** | Meta eski oEmbed'i 3 Kas 2025'te kaldırdı; yeni Meta oEmbed Read **İşletme Doğrulaması + App Review** ister ve `author_name`/`thumbnail_url` alanları kaldırıldı. İzinsiz kazıma ToS ihlalidir. | Yüksek | **ASLA SCRAPING YAPMA (Ekran görüntüsü OCR kullan)** |

## 3. MVP'de Olması Gereken Arama Deneyimi

- **İstanbul Kısıtlı Anlık Arama:** Lambus'un yaptığı dünya geneli arama hatasını (`P2-A-080`) yapma; yalnızca İstanbul sınırları içinde ara.
- **Türkçe Normalizasyon + Takma Adlar:** `kadikoy` = `Kadıköy`, `yerebatan` = `Yerebatan Sarnıcı`, `galata` = `Galata Kulesi`.
- **Hızlı Filtre Çipleri:** `Şu An Açık`, `Ücretsiz / 1 TL`, `MüzeKart Geçerli`, `Kapalı Mekan (Yağmur)`, `Semt (Kadıköy / Fatih / Beyoğlu / Beşiktaş)`.
