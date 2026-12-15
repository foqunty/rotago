> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 07 — Performans raporu

Bu belgede yalnız ölçülmüş şeyler sayı taşır. Ölçülmeyen her şey **Ölçülmedi** yazar ve nasıl ölçüleceği verilir. Hiç Lighthouse, LCP, INP, CLS, gecikme (p50/p95) veya QPS ölçümü yapılmadı.

## Ölçülenler: paket (bundle) boyutu

**Ne ölçüldü:** `/private/tmp/claude-501/s/945532243615/scratchpad/prod/.next` içindeki production build. Ana mühendis bunun güncel kodun production build'i olduğunu söyledi; bu belge bunu yeniden doğrulamadı (dosya tarihleri 16 Aralık 00:49). Build 00:49'da alındı. Sonraki commit'ler (`a018329`, `ed4fae0`) ve commit edilmemiş değişiklikler (`Venues.tsx`, yeni `/api/places`, `providers/`) bu build'e girmemiş olabilir; rota boyutları değişmiş olabilir. Bu yüzden sayılar "yaklaşık güncel" kabul edilmeli, kesin değil.

**Yöntem ve sonuçlar** (hepsi `static/chunks` altında, 16.12.2026, tek ölçüm, tekrarlanmadı):

| Ölçüm | Komut/kaynak | Sonuç |
|---|---|---|
| Klasör boyutu | `du -sk .next/static/chunks` | 1044 KB (diskte, blok boyutuyla) |
| Dosya sayısı | `ls \| wc -l` | 24 (JS + 1 CSS) |
| Ham JS toplamı | `cat *.js \| wc -c` | 966.868 bayt |
| Tek tek gzip toplamı (JS + CSS) | her dosya için `gzip -c f \| wc -c` toplamı | 314.660 bayt |
| Tüm JS'in birleşik gzip'i | `gzip -c *.js \| wc -c` | 304.056 bayt |
| CSS | tek dosya | 49.762 bayt (ham) |
| En büyük 5 JS parçası (ham) | `ls -S -l` | 229.321 · 165.619 · 148.481 · 112.594 · 110.375 bayt |

**Rota başına ilk yükleme JS'i** (sıkıştırılmamış, `.next/diagnostics/route-bundle-stats.json`, build'in kendi raporu):

| Rota | Bayt |
|---|---|
| `/trips/[id]` | 611.030 |
| `/explore` | 605.369 |
| `/` | 603.152 |
| `/onboarding` | 602.279 |
| `/places/[id]` | 601.344 |
| `/saved` | 587.965 |
| `/privacy` | 586.913 |
| `/trips` | 586.375 |
| `/trips/[id]/print` | 585.487 |
| `/payment/failed`, `/payment/success` | 585.436 |
| `/_not-found`, `/credits`, `/payment/cancelled`, `/stats` | 585.172 |

Okuma: her rotanın ilk yükü 585–611 KB arası sıkıştırılmamış JS. Yaklaşık 585 KB'ı ortak (framework + ortak kod); rotaya özel kısım yalnız 0–26 KB.
Bu sayı kullanıcının hissedeceği hız hakkında bir şey **söylemez**; ağda aktarılan boyut gzip/brotli sonrasıdır ve bu belge rota başına aktarılan boyutu ölçmedi.

## Ölçülenler: statik varlıklar ve veri

| Ölçüm | Yöntem | Sonuç |
|---|---|---|
| `public/photos` | `du -sk`, `ls` | 25 JPG, toplam 28.564 KB (~28,5 MB). En büyüğü `gulhane-parki.jpg` 1.879.589 bayt. İkinci: `suleymaniye-camii.jpg` 1.827.084 bayt |
| `src/data/venues.json` | `wc -c`, `node` | 4.005.724 bayt, 15.840 satır |
| `src/data/places.json` | `wc -c` | 47.038 bayt |

Etkiler (akıl yürütme, ölçüm değil):
- Fotoğraflar paketin en büyük kalemidir. Service worker `/photos/`'u önbellek öncelikli saklıyor; hepsi gezilirse yerel depolama 28,5 MB'a kadar büyüyebilir. Gerçek kullanım ölçülmedi.
- `venues.json` sunucuda bir kez ayrıştırılıp bellekte tutulur (`venues.ts`, instance başına). 4 MB dosyanın bellek maliyeti ölçülmedi.
- `places.json` her `getPlaces()` çağrısında diskten okunur (önbelleksiz). Süresi ölçülmedi.

## Ölçülmeyenler ve nasıl ölçülür

| Konu | Durum | Nasıl ölçülür |
|---|---|---|
| Lighthouse puanları | Ölçülmedi | Production build'i `npm start` ile aç; Chrome DevTools Lighthouse (mobil) veya `npx lighthouse http://localhost:3000 --preset=perf`. En az 3 tekrar, medyan |
| LCP / INP / CLS | Ölçülmedi | Laboratuvar: Lighthouse. Saha: deploy sonrası Vercel Speed Insights (fiyat sayfası: Hobby'de 10 bin olay/30 gün) veya `web-vitals` kütüphanesi. p75 mobil alınır |
| API gecikmesi (p50/p95) | Ölçülmedi | Staging'e karşı `autocannon` veya `k6`: `POST /api/trips`, `GET /api/trips/:id`. Yerel makine ölçümü Supabase ağ gecikmesini içermez; staging gerekir |
| QPS / eşzamanlılık | Ölçülmedi | Aynı araçlarla artan yük; hata oranı ve gecikmenin bozulduğu nokta |
| Plan üretim süresi (`generatePlan`) | Ölçülmedi | Test içinde `performance.now()` ile 14 günlük plan için 100 tekrar |
| Veritabanı sorgu süreleri | Ölçülmedi | Supabase panelinde sorgu performansı / `pg_stat_statements`; `explain analyze` |
| Soğuk başlangıç (cold start) | Ölçülmedi | Deploy sonrası boşta bırakılmış fonksiyona ilk istek süresi |
| Bellek kullanımı | Ölçülmedi | `process.memoryUsage()` veya Docker `stats` |
| Service worker önbellek boyutu | Ölçülmedi | Tarayıcıda `navigator.storage.estimate()` |
| Ağda aktarılan boyut (gzip/brotli) | Ölçülmedi | DevTools Network sekmesi, "Transferred" sütunu, önbellek kapalı |
| Görsel yükleme maliyeti | Ölçülmedi | Aynı Network ölçümü; `next/image` veya önceden küçültme sonrası karşılaştır |

## Hızlı kazanç adayları (ölçülmeden önce, doğrulanmamış)

1. `public/photos` boyutlarını küçült / modern biçime çevir (en büyük dosya 1,88 MB).
2. `places.json`'u modül düzeyinde önbelleğe al.
3. Ölçümden sonra karar ver; ölçmeden "hızlandırma" yapma.

## Bu oturumda koşan test süresi

`npx vitest run` ~240 ms sürdü (çalışma ağacında). Bu bir uygulama performansı değil, birim test süresidir; yalnız bilgi için.
