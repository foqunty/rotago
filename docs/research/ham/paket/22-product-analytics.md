# 22 — Ürün Analitiği, Tutundurma ve Ölçüm Planı

**Erişim Tarihi:** 15 Aralık 2026 | **Not:** Doğrulanmamış sektör benchmark oranları uydurulmamıştır; tüm metrikler RotaGo'nun kendi ilk 30–90 günlük taban çizgisini ölçmek için tanımlanmıştır.

## 1. North Star Metric (Kuzey Yıldızı Metriği)

**Önerilen North Star Metric:** **Haftalık Gerçekleştirilen Doğrulanmış Gezi Günleri (Weekly Verified Active Trip Days)** — En az 1 durağı "Tamamlandı" olarak işaretlenen veya harici navigasyon başlatılan, aktif İstanbul/mikro-gezi günlerinin sayısı.
- **Neden bu metrik?** Yalnızca "plan oluşturma" metriği boş meraklıları (tourist clicks) sayar. Kullanıcının sokakta uygulamayı açıp yol tarifi başlatması veya durağı tamamlaması hem gerçek değerin, hem ödeme isteğinin, hem de tekrar kullanımın en dürüst öncül göstergesidir.

## 2. Olay (Event) Takip Şeması (Supabase / PostHog / Plausible Uyumlu)

| Metrik | Olay Adı (`event_name`) | Tetikleyici | Zorunlu Özellikler | Hesaplama Formülü | İş Amacı | Gizlilik Kuralı |
|---|---|---|---|---|---|---|
| Landing -> Onboarding | `onboarding_started` | "Kayıtsız Plan Oluştur" tıklaması | `referrer`, `device_type` | `onboarding_started / landing_views` | Değer önerisi netliği | Çerezsiz/anonim oturum ID |
| Onboarding Tamamlama | `onboarding_completed` | 4. adım sonu / plan üretimi | `steps_skipped`, `duration_sec`, `status_type` | `onboarding_completed / onboarding_started` | Adım bazlı sürtünme tespiti | Kişisel kimlik yok |
| İlk Anlamlı Plan (TTFV) | `itinerary_generated` | 1. Gün başarıyla ekrana çizildiğinde | `generation_ms`, `days_count`, `verified_poi_pct` | Medyan `generation_ms` + `onboarding_duration` | Hız ve güven sağlama | Anonim |
| Harita Kullanımı | `map_pin_interacted` | Haritada pin seçimi / gün filtresi | `day_index`, `view_mode` | `map_pin_interacted / itinerary_generated` | Harita UX etkililiği | Konum koordinatı saklama |
| Plan Düzenleme | `activity_swapped` / `itinerary_edited` | Değiştir, Taşı, Kilitle, Undo | `edit_type`, `used_undo`, `plan_b_trigger` | Düzenlenen plan % | Esneklik değeri | Anonim |
| Navigasyon Başlatma | `external_nav_launched` | "Yol Tarifi Başlat" tıklaması | `nav_app` (`google`/`apple`/`citymapper`), `mode` | `external_nav_launched / active_trip_sessions` | Sokakta gerçek kullanım | Kesin GPS saklama |
| Aktivite Tamamlama | `activity_completed` | Bugün Modu "✓ Tamamladım" | `poi_id`, `day_index`, `is_verified` | Tamamlanan / Planlanan aktivite % | **North Star besleyicisi** | Anonim/kullanıcı rızalı |
| Gün İçi Geri Dönüş | `today_mode_reopened` | Aynı gezi gününde 2.+ oturum | `session_count_today` | Aynı gün >=2 kez açan aktif gezgin % | Gezi sırası tutundurma | Anonim |
| Geziler Arası Kayıt | `place_saved` | "Kaydet" + "Neden?" notu | `source` (`search`/`weekend`/`ocr`), `has_note` | 30 günde >=1 yer kaydeden kullanıcı % | Geziler arası canlılık | Özel varsayılan |
| Ödeme Duvarı & Dönüşüm | `paywall_viewed` -> `checkout_completed` | Gün 2 kilidi / PDF tıklaması | `package_tier` (`49`/`79`/`149`), `trigger_point` | `checkout_completed / paywall_viewed` | Etik monetizasyon sağlığı | Kart verisi sunucuda tutulmaz |
| 2. Gezi & Uzun Vade | `second_trip_created` | Kullanıcının >=2. planı oluşturması | `days_since_first_trip`, `trip_type` (`weekend`/`multi_day`) | 30 / 90 / 180 gün geri dönüş % | Gerçek uzun vadeli tutundurma | Rızalı hesap |
