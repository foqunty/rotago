# 08 — Harita Deneyimi, Navigasyon ve CBS (GIS) Teknik Araştırması

**Erişim Tarihi:** 15 Aralık 2026 | **Veri Dosyası:** `map-experience-comparison.csv` | **Hedef Yığın:** Next.js + TypeScript + Supabase

## 1. Harita Motoru, Karo, Rota ve Toplu Taşıma Teknik Kıyaslaması

| Bileşen | Rol | Ücretsiz Katman & Fiyat | Çevrimdışı Uygunluk | RotaGo Kararı |
|---|---|---|---|---|
| MapLibre GL JS | Harita Motoru (WebGL) | %100 Ücretsiz (Açık Kaynak) | Evet (Vektör karo ile) | ÖNERİLEN (V1.0/MVP yükseltme) |
| Leaflet | Harita Motoru (DOM/Canvas) | %100 Ücretsiz (Açık Kaynak) | Kısmi (Raster karo) | 48 SAAT MVP İÇİN UYGUN (Sonra MapLibre) |
| Protomaps / PMTiles | Vektör Harita Karosu | Kendi barındırma (R2/S3 kuruş düzeyinde) | Evet (Yasal çevrimdışı arşiv!) | EN İYİ BÜTÇE DOSTU TABAN HARİTA |
| OSMF Standart Karolar | Raster Harita Karosu | Ücretsiz (SLA yok, ağır uygulama YASAK) | YASAK (Toplu indirme yasak) | ÜRETİMDE KULLANMA (Sadece geliştirme) |
| Mapbox GL JS | Harita Motoru + Karo | 50.000 web yükleme/ay ücretsiz | Mobil SDK ağırlıklı | Yedek seçenek (vendor lock-in riski) |
| Google Maps Platform | Harita + Places + Routes | Mar 2025+: Essentials 10K, Pro 5K, Enterprise 1K/ay ücretsiz; üstü $5-$7/1K | YASAK (Karo önbellekleme yasak) | KARMA KULLANMA; yalnızca ücretsiz deep-link kullan |
| OpenRouteService (ORS) | Yürüyüş/Eğim Rota API | Ücretsiz: 2.000 rota/gün, 2.000 yükselti/gün, 500 matris/gün | Kendi sunucunda sınırsız | MVP YÜRÜYÜŞ VE YOKUŞ ROTASI İÇİN EN İYİ |
| OSRM | Rota Motoru (C++) | Demo sunucu üretimde YASAK; kendi VPS'inde ücretsiz | Kendi sunucunda | Trafik büyüyünce self-host alternatifi |
| GraphHopper | Rota API | Ücretsiz: 500 kredi/gün (max 5 durak); Basic €69/ay | Kendi sunucunda | ORS (2.000/gün) daha avantajlı |
| OpenTripPlanner (OTP2) | Çok Modlu GTFS Rota | Ücretsiz yazılım; yüksek RAM (2-10+ GB) | Hayır | MVP'DE YAPMA (Harici navigasyona aktar) |
| Google/Apple Maps & Citymapper Deep Links | Harici Canlı Navigasyon | %100 Ücretsiz, API anahtarı gerektirmez | Uygulamaya bağlı | MVP CANLI NAVİGASYON STANDARDI |

### Kritik Lisans ve Maliyet Uyarıları (Resmi Dokümantasyon)
1. **OSMF Standart Karolarını Üretimde Kullanma:** OpenStreetMap Vakfı standart karo sunucusu (`tile.openstreetmap.org`) SLA sunmaz ve ağır uygulama/toplu indirme trafiğini bildirim yapmaksızın bloklar ([OSMF Tile Policy](https://operations.osmfoundation.org/policies/tiles/)).
2. **Google Maps Verisini OSM/MapLibre ile Asla Karıştırma:** Google Maps Platform Hizmet Şartları Bölüm 3.2.3, Google Places/Routes/Geocoding verilerinin Google dışı bir haritada (Leaflet/MapLibre) gösterilmesini ve harita karolarının çevrimdışı önbelleklenmesini **kesin olarak yasaklar** ([Google Maps Terms](https://cloud.google.com/maps-platform/terms)). Ayrıca Mart 2025 sonrası sabit \$200 kredi kalkıp SKU bazlı limitlere (Essentials 10K, Pro 5K, Enterprise 1K/ay) geçilmiştir ([Google Maps Pricing](https://developers.google.com/maps/billing-and-pricing/overview)).
3. **Bütçe Dostu Yasal Altın Yığın:**
   - **48 Saat MVP:** Mevcut **Leaflet** (41,8 kB gzip — çok hızlı kurulum) + ticari ücretsiz katmanlı vektör/raster karo veya düşük trafikli demo + **OpenRouteService** ücretsiz katmanı (**2.000 yürüyüş rotası/gün, 2.000 yükselti/gün**; [HeiGIT Plans](https://account.heigit.org/info/plans)).
   - **V1.1 (1. Ay):** **MapLibre GL JS** (`next/dynamic`, `ssr: false`) + Cloudflare R2/Supabase Storage üzerinde kendi barındırılan tek dosya **İstanbul Protomaps `.pmtiles`** ([Protomaps](https://docs.protomaps.com/pmtiles/maplibre)) — kuruş maliyet, 60fps WebGL ve **%100 yasal çevrimdışı vektör harita** (`© OpenStreetMap contributors` atfıyla).
4. **İstanbul Toplu Taşıma (OTP2 Yapma):** İBB Açık Veri Portalı'nda İETT GTFS mevcuttur ([data.ibb.gov.tr](https://data.ibb.gov.tr/en/dataset/iett-gtfs-verisi)), ancak Metro İstanbul, TCDD Marmaray, Şehir Hatları ve dolmuş verileri parçalıdır; OpenTripPlanner 2 ise 2–10+ GB RAM ister ([OTP2 Docs](https://docs.opentripplanner.org/en/latest/System-Requirements/)). Bu yüzden MVP'de özel toplu taşıma motoru kurulmamalıdır.

## 2. Harici Navigasyon Uygulamalarına Resmi Deep-Link Aktarımı

Mobil web uygulamasında yerleşik turn-by-turn navigasyon kurmak **yanlıştır**: web tarayıcıları ekran kilitlenince arka plan GPS'i durdurur, `watchPosition()` pili hızla tüketir (`P2-A-090`) ve canlı İstanbul trafiği/İETT verisini veremez. Bunun yerine **%100 ücretsiz, API anahtarsız resmi evrensel bağlantılar** kullanılmalıdır:
- **Google Maps (Evrensel Birincil CTA — iOS & Android):** `https://www.google.com/maps/dir/?api=1&destination={lat},{lng}&travelmode=transit` (veya `walking`) ([Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started))
- **Apple Maps (iOS Seçeneği):** `https://maps.apple.com/?daddr={lat},{lng}&dirflg=r` (`w`=yürüyüş, `r`=toplu taşıma; iOS 18.4+ yeni format: `https://maps.apple.com/directions?destination={lat},{lng}&mode=transit`) ([Apple MapKit Docs](https://developer.apple.com/documentation/mapkit/unified-map-urls))
- **Citymapper (İstanbul Toplu Taşıma Seçeneği):** `https://citymapper.com/directions?endcoord={lat}%2C{lng}&endname={encodedName}` ([Citymapper Guide](https://citymapper.com/news/2386/launch-citymapper-for-directions))

## 3. RotaGo Mobil Harita UX Spesifikasyonu (Kullanıcı Gezide Haritayı Açınca Ne Görmeli?)

1. **Üst Yatay Şerit:** Tek dokunuşlu gün filtreleri (`Tümü`, `Gün 1` [Mavi], `Gün 2` [Zümrüt], `Gün 3` [Amber]).
2. **Harita Tuvali (%65 ekran):**
   - Her durak **sıra numaralı ve gün renkli pin** (`1`, `2`, `3`) ile gösterilir; çakışan pinler otomatik kümelenir.
   - Duraklar arasında **yürüyüş kesikli çizgisi** (süre + km etiketi) ve Boğaz/uzun geçişlerde **vapur/metro ikonu**.
   - Sağ altta tek dokunuşlu **"Konumum"** (one-shot `getCurrentPosition`) ve **"Günü Sığdır"** butonu.
3. **Alt Çekmece (Persistent Bottom Sheet — %35 kapalı / %75 açık):**
   - **Kritik Kural:** Alt çekmecedeki liste kaydırılırken **harita kamerası zıplamaz**; yalnızca ilgili pin büyüyüp vurgulanır (`r/JapanTravelTips` Wanderlog şikâyeti çözümü).
   - Seçili pin kartı tek dokunuşla açılır: Mekan adı, **Açık/Kapalı durumu**, **Senin fiyatın (TL)**, yürüyüş süresi ve dev birincil buton: **"Yol Tarifi Başlat"** (Google Maps / Apple Maps / Citymapper seçici).
