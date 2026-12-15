# 24 — 48 Saatlik MVP Yol Haritası ve 30–60 Günlük Gelişim Planı

**Erişim Tarihi:** 15 Aralık 2026 | **Teknik Yığın:** Next.js + TypeScript + Supabase + Leaflet (MVP) -> MapLibre/PMTiles (V1.1)

## Faz 0 — Perşembe Öncesi 48 Saatlik MVP (NEXA Tam Uyumlu)

| Saat Bloğu | Odak | Somut Çıktılar ve Kabul Kriterleri |
|---|---|---|
| **0–10. Saat** | Veri & Deterministik Motor | 60–80 doğrulanmış İstanbul POI JSON + Supabase tablosu (Kadıköy, Fatih/Sultanahmet, Beyoğlu/Karaköy, Beşiktaş/Ortaköy); kapalı gün/Cuma/resmi tatil kuralları; Öğrenci/TC/Yabancı üçlü tarife + MüzeKart/1 TL İBB ROI + Bütçe Kilidi motoru. |
| **10–22. Saat** | Kayıtsız Onboarding & Plan/Düzenleme UI | 4 görsel adımda 12 soru (8 çekirdek + 4 atlanabilir, kayıt yok); şeffaf adım adım yükleme; 1. Gün tam açık + **"Neden bu mekan?"** + Tasarruf Özeti; Tek Aktivite Değiştir + Kilitle + Yarına Taşı + 8 sn Geri Al (Undo) + Hafif Yağmur/Gecikme B Planı. |
| **22–34. Saat** | Mobil Harita & Bugün Modu | Zıplamayan alt çekmeceli Leaflet harita (gün renkli numaralı pinler); tek elli **Bugün Modu** (sıradaki durak, son giriş sayacı, Tamamla/Atla); Google Maps, Apple Maps ve Citymapper resmi deep-link butonları; "Neden?" notlu Kayıtlı Mekanlar + kayıtsız paylaşım linki. |
| **34–44. Saat** | Etik Monetizasyon, PDF/ICS & Analitik | 3 paketli şeffaf ödeme ekranı (Ücretsiz / 49–79 TL Gezi Kilidi / 149 TL Grup); Supabase sunucu tarafı (server-side) ödeme yetkilendirme (sandbox); temiz PDF + `.ics` takvim dışa aktarma; temel olay analitiği (`onboarding_completed`, `itinerary_generated`, `external_nav_launched`, `checkout_completed`). |
| **44–48. Saat** | QA, Mobil Performans & Demo | Mobil 390px tek el testi, Kadıköy 3 günlük öğrenci senaryosu uçtan uca demo provası, LCP/INP kontrolü, hata durumları. |

## Faz 1 — İlk 30 Gün (V1.1: Tutundurma ve Harita Yükseltmesi)

- **MapLibre GL JS + İstanbul Protomaps `.pmtiles`** (60fps WebGL + sıfır lisans riski).
- **PWA Çevrimdışı Bugün Modu** (Service Worker + IndexedDB aktif gün önbelleği).
- **Ekran Görüntüsü OCR + TikTok oEmbed + OpenGraph İçe Aktarma** (IG/TikTok kayıtlarını doğrulanmış İstanbul haritasına çeviren ana büyüme motoru).
- **Hafta Sonu İstanbul (Yarım Günlük Kaçışlar)** + Kişisel Semt Haritası + Tasarruf Kumbarası + OpenRouteService yokuş/erişilebilirlik uyarıları + kullanıcı "Hata Bildir" akışı.

## Faz 2 — 30–60. Gün (V1.2: Gelir Ölçekleme ve Grup)

- **İngilizce Yabancı Turist Sürümü (\$4,99 Tek Seferlik İstanbul Pass):** Aynı doğrulanmış altyapı üzerinden döviz geliri.
- **Kayıtsız Grup Oylaması & Sınırsız Harcama Bölüşümü** (149 TL Grup Paketi değerini katlamak için).
- **2. ve 3. Şehir Genişlemesi (İzmir, Kapadokya/Antalya)** — yalnızca aynı doğrulanmış POI ve resmi tarife standardıyla.
