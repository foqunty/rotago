# 01 — Önceki Araştırma (Faz 1) Bağımsız Denetim Raporu

**Denetlenen Dosyalar:** `competitors.csv` (30 satır), `user-reviews.csv` (136 satır), `feature-comparison.csv` (34 satır), `opportunity-scoring.csv` (22 satır), `RotaGo-NEXA-Hafta7-Pazar-Raporu.pdf` (3 sayfa) | **Denetim Tarihi:** 15 Aralık 2026

## 1. Veri Bütünlüğü ve Yorum Seti (`user-reviews.csv`) Denetimi

Programatik Python denetimiyle Faz 1'deki 136 yorum satırı tek tek incelendi:

| Denetim Kriteri | Faz 1 İddiası / Durumu | Faz 2 Denetim Bulgusu | Durum |
|---|---|---|---|
| Toplam kayıt vs. benzersiz URL | 136 yorum, 32 benzersiz URL | Paylaşılan URL'ler büyük ölçüde aynı Reddit başlığındaki farklı yorumculara ait (ör. `r/TripIt` 13, `r/wanderlog` 12, `r/TravelPlanners` 11 yorum). | Kısmen Doğrulandı |
| Yazar tekilliği | 136 benzersiz yorum | `r/travelwithAI OP` **3 ayrı satırda** (`R059`, `R078`, `R108`) ve `u/boyuan-dong` **2 ayrı satırda** (`R058`, `R076`) yer alıyor. Benzersiz yazar sayısı en fazla **133**. | Düzeltildi |
| Tarih ve `Son_12_Ay` tutarlılığı | 76 son 12 ay, 60 eski | Tarih-bayrak çelişkisi **0** (tamamen tutarlı). | Doğrulandı |
| Şikâyet paydası matematiği | `n = 93` şikâyet/karışık yorum | `Negatif (67) + Karışık (23) = 90`. Faz 1, 3 `Pozitif` satırı (`R005`, `R080`, `R082`) sorun kategorisine atayarak paydayı 93'e şişirmiş. | Hata Düzeltildi |
| Yanlış sınıflandırılan pozitifler | `POSITIVE_ONLY = 43` | `R052` (TripIt paylaşımlı plan görüntüleme hatası) ve `R125` (Piri Guide hızlı şarj tüketimi) açık sorun içermesine rağmen `POSITIVE_ONLY` etiketlenmiş. | Hata Düzeltildi |
| Platform ve ürün yanlılığı | 7 platform | **%61,0 Reddit** (83/136), **%38,2 yalnızca 2 ürün** (Wanderlog 35 + TripIt 22), **%86,8 yıldız puanı eksik** (118/136). TripShape, GeziBilen, Radar Türkiye için **0 yorum**. | Faz 2'de Dengelendi |
| Çoklu etiketleme eksikliği | Tek sorun kategorisi | Bir kullanıcı hem arayüz karmaşasından hem abonelikten şikâyet ettiğinde ikincil sorun kayboluyordu. | Faz 2'de Eklendi |

## 2. Rakip, Fiyatlandırma ve Pazar Gelişmeleri Bağımsız Doğrulaması

| Konu | Faz 1 Kaydı | 15 Aralık 2026 Doğrulaması | Kanıt URL |
|---|---|---|---|
| **Wanderlog fiyat** | Web Pro \$39,99/yıl (yıllık) | **Doğrulandı.** Resmi web sayfası yıllık \$39,99/yıl listeler; aylık yalnızca belirli mağaza/bölge akışlarında görülür. | [wanderlog.com/pro](https://wanderlog.com/pro) |
| **Tripsy Android** | Android yok | **Doğrulandı.** Apple ekosistemi özel; Android için yalnızca bekleme listesi ve `my.tripsy.app` salt okunur web görünümü var. | [tripsy.app/android](https://tripsy.app/android) |
| **Mindtrip Android** | Android yok | **Doğrulandı.** Resmi Android uygulaması yok (Eyl 2026'da sahte bir kopya uygulama çıkıp 18 Eki 2026'da kaldırıldı). | [SmartRemoteGigs](https://smartremotegigs.com/software/mindtrip/) |
| **Sygic Travel / Tripomatic** | Birlikte anıldı | **Güncellendi.** Sygic Travel tamamen **Tripomatic** markasına döndü (`com.tripomatic`), eski URL yönlendiriyor. | [tripomatic.com/en](https://tripomatic.com/en) |
| **Layla & Expedia** | 31 Tem 2026 satın alımı; Ara 2026 \$0 | **Doğrulandı + Kritik Ek:** `tripplanner.ai` artık bağımsız çalışmıyor, kullanıcıyı doğrudan Layla.ai akışına yönlendiriyor. | [Expedia IR](https://ir.expediagroup.com/news-and-events/news/news-details/2026/Expedia-Group-acquires-Layla-accelerating-its-AI-powered-trip-planning-and-booking-strategy/default.aspx), [tripplanner.ai](https://tripplanner.ai/) |
| **TripHobo durumu** | Başarısız / zorlanan | **Nicel kanıt eklendi:** Son 30 günde %91,3 erişilebilirlik, 9 kesinti — gerçekten kararsız/eski durumda. | [SaaSHub Status](https://www.saashub.com/triphobo-status) |
| **TripShape TR fiyatı & v3.0.1** | TR TL fiyatı "Bilinmiyor" | **Düzeltildi & Güncellendi:** TR App Store fiyatı **₺79,99–₺149,99/hafta, ₺799,99–₺1.499,99/yıl**; 4 Kas 2026 v3.0.1 ile yerleşik navigasyon ve 10 günlük renkli harita eklendi! | [App Store TR](https://apps.apple.com/tr/app/tripshape-ai-travel-planning/id6752625096) |
| **Eksik büyük rakipler** | 30 rakip | **Polarsteps, Lambus, Citymapper, Moovit, Organic Maps, OsmAnd, Komoot, GetYourGuide, Airbnb Experiences, Atlas Obscura, MüzeKart, Otobüsüm Nerede** Faz 1'de yoktu. | Faz 2 `expanded-competitors.csv` |

## 3. Çürütülen veya Revize Edilen Faz 1 Stratejik Varsayımları

1. **"7 soruluk onboarding + tek ücretli paket" önerisi:** NEXA'nın **10–20 soru** ve **2–3 fiyat paketi** şartıyla doğrudan çelişiyordu. Faz 2'de 12 soruluk atlanabilir görsel akış ve 3 şeffaf aboneliksiz paketle uyum sağlandı.
2. **"Üniversite öğrencileri birincil gelir hedefidir" varsayımı:** Öğrenciler fiyat esnekliği en yüksek ve ödeme gücü en düşük segmenttir (`P2-A-033`). Öğrenciler **ücretsiz viral büyüme motoru**, genç çiftler/arkadaş grupları ve 2. faz yabancı turistler ise **ana gelir motoru** olmalıdır.
3. **"Benzersizlik sadece Gerçeklik Kontrolü + MüzeKart'tadır" dar bakışı:** Faz 1 harita UX'i, plan düzenleme sürtünmesi, seyahat sırası "Bugün Modu" ve seyahat sonrası tutundurmayı ihmal etti. Kullanıcı bir uygulamayı yalnızca doğru saatler için değil, **gezi sırasında Google Maps'e kaçmadan tek elle kullanabildiği ve planını bozmadan düzenleyebildiği** için elinde tutar.

## 4. Önerilen Veri Seti Düzeltmeleri

- `verified-user-reviews.csv` içinde Faz 1 kayıtları `P1-R001..R136` koduyla korunup 5 hatalı sınıflandırma (`R005`, `R052`, `R080`, `R082`, `R125`) düzeltildi, ürün adları standartlaştırıldı (`TripIt Pro` -> `TripIt`, `Sikayetvar` -> `Şikayetvar`), çoklu sorun etiketleme (`Ana_Sorun` + `Ikincil_Sorun`) eklendi ve 203 yeni Faz 2 kaydıyla toplam **339 doğrulanmış kayıt** oluşturuldu.
