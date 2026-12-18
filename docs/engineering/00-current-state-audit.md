> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 00 — Mevcut durum denetimi

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


Tarih: 16.12.2026. Kapsam: `/Users/sedatcoban/Desktop/RotaGo/rotago`.
Kaynak: kodun okunması + ana mühendisin bugün doğruladığı sonuçlar. "Ana mühendis" ile işaretli satırları bu belge yeniden çalıştırmadı.

## Önemli uyarı: çalışma ağacı temiz değil

Altyapı işleri (service worker, istek sınırı, CI, Dockerfile) commit edildi: `6cf29b3`, `a018329`, `ed4fae0`. `git status` (16.12.2026, 01:06) ise şunu gösteriyor: commit edilmemiş değişiklikler `scripts/refresh-venues.mjs`, `src/app/explore/Venues.tsx`, `src/lib/venues.ts`, `src/lib/venues.test.ts`; izlenmeyen yeni dosyalar `src/app/api/places/`, `src/lib/providers/` (Overpass), `src/lib/provinces.ts`, `src/lib/taxonomy.ts`. Yani mekân/yer verisinde süren, Türkiye geneline açılan bir iş var. Bu belge o işi doğrulamadı.

Bu belge yazılırken `npx vitest run` iki kez çalıştırıldı (00:59 ve 01:06): **1 başarısız, 32 geçti, 5 atlandı.** Başarısız olan `src/lib/venues.test.ts`: test artık her satırda `city` istiyor, ama `src/data/venues.json` 15.840 satırın hepsinde `city` yok (`node` ile sayıldı). Süren değişikliğin yarım kalmış hali gibi görünüyor; nedeni doğrulanmadı. Ayrıntı: [10 §16](10-final-engineering-report.md).

## Durum etiketleri

VERIFIED WORKING · IMPLEMENTED BUT UNVERIFIED · PARTIALLY IMPLEMENTED · MISSING · BROKEN · BLOCKED BY EXTERNAL CONFIGURATION · DEFERRED WITH JUSTIFICATION · NOT APPLICABLE

## Bileşen tablosu

| Bileşen | Durum | Kanıt |
|---|---|---|
| Plan motoru (deterministik, LLM yok) | VERIFIED WORKING | `src/lib/engine.ts`; `engine.test.ts` (10 persona 10 farklı plan, kapalı gün, durak değiştirme) geçti |
| Veri kaynak/tarih kuralı (yerler) | VERIFIED WORKING | `src/data/places.json`; `data.test.ts` "her saat/ücret kaynak ve tarih taşır" geçti |
| Mekân verisi (otel/yeme-içme) | BROKEN | `venues.test.ts` şu an başarısız (`city` eksik, 15.840 satır). Commit edilmemiş değişiklik sürüyor |
| `GET /api/places` (Overpass/OpenStreetMap, 81 il) | IMPLEMENTED BUT UNVERIFIED | `src/app/api/places/route.ts`, `src/lib/providers/overpass.ts`: izlenmeyen dosyalar, yeni. 30 istek/dk sınırı, 24 saat bellek önbelleği (instance başına), iki halka açık Overpass sunucusu. Bu belge çalıştırmadı, test yok |
| Haftalık mekân yenileme | IMPLEMENTED BUT UNVERIFIED | `scripts/refresh-venues.mjs`, `scripts/weekly-venues.sh`. Sedat'ın bilgisayarında, açık ve uyanıkken çalışır (README). Bu oturumda koşturulmadı |
| Yol süresi / mesafe | PARTIALLY IMPLEMENTED | Kuş uçuşu (haversine) × 1,3, "tahmin" etiketli. Rota sağlayıcısı yok (README "Bilinen sınırlar") |
| Yol tarifi | IMPLEMENTED BUT UNVERIFIED | `DirectionsLinks.tsx`, `client.ts` Google/Apple Haritalar bağlantısı açar. Tarayıcıda tıklama denenmedi |
| Sahiplik (anonim çerez) | VERIFIED WORKING | `src/lib/session.ts`; README "Kırma testi": 11 deneme engellendi (kendi `curl` testimiz) |
| Hesap / giriş (Supabase Auth) | DEFERRED WITH JUSTIFICATION | Bkz. [03](03-security-and-privacy.md) §Kimlik doğrulama |
| Paywall (1. gün ücretsiz, kalan kilitli) | VERIFIED WORKING | `view.ts` yalnız 1. günü döner; `view.test.ts` geçti; README kırma testi |
| Fiyat hesabı (sunucuda) | VERIFIED WORKING | `packages.ts`; `packages.test.ts`, `settle.test.ts` geçti |
| Ödeme: checkout → iyzico → callback → settle | IMPLEMENTED BUT UNVERIFIED | Birim testler geçti (`settle.test.ts`, `iyzico.test.ts`). Sandbox'ta uçtan uca ödeme bu belgede doğrulanmadı. Yalnız iyzico SANDBOX, gerçek para yok |
| Webhook imza doğrulama | BLOCKED BY EXTERNAL CONFIGURATION | Kod var (`iyzico.test.ts` imza testi geçti). iyzico hesabında "webhook signature" özelliğinin açılması gerekiyor (README) |
| Canlı (gerçek para) ödeme | BLOCKED BY EXTERNAL CONFIGURATION | Canlı iyzico üye iş yeri başvurusu yok. Bkz. [09](09-cost-analysis.md) |
| Yarış koşulu koruması (ödeme/değiştirme) | VERIFIED WORKING | `updatePlan(expectedPackage)`; `npm run test:db` gerçek Supabase'de 5 geçti (ana mühendis) |
| Veri deposu: Supabase Postgres | VERIFIED WORKING | `supabase/migrations/20261215000000_init.sql`; `test:db` 5 geçti; `/api/health` → `{"ok":true,"store":"supabase","db":true,"payments":true}` (yerel prod build, ana mühendis) |
| Dosya deposu (`.data/db.json`) | VERIFIED WORKING | Yerel geliştirme yedeği. Prod'da `ALLOW_FILE_STORE=1` olmadan reddedilir (`store.ts`) |
| RLS (tüm tablolarda açık, policy yok) | IMPLEMENTED BUT UNVERIFIED | Migration'da `enable row level security` (okundu). anon/publishable anahtarla erişimin reddedildiği ayrıca denenmedi |
| PostGIS | NOT APPLICABLE | Migration'da yok; koordinatlar JSON dosyalarında. Bkz. [02](02-supabase.md) |
| Veri silme ("Verimi sil", `DELETE /api/me`) | VERIFIED WORKING | `store-supabase.int.test.ts` "deleting the owner…" geçti (gerçek Supabase) |
| İstek sınırı (rate limit) | PARTIALLY IMPLEMENTED | `ratelimit.ts` bellek içi, instance başına. feedback 6. istek 429 + `Retry-After: 600` (ana mühendis); `ratelimit.test.ts` geçti. Dağıtık değil |
| Çevrimdışı (service worker) | VERIFIED WORKING | `public/sw.js`; Playwright Chromium + yerel prod build: ağ kapalıyken plan, 4 durak ve "İnternet yok" bandı göründü (ana mühendis). Claude uygulamasının yerleşik tarayıcısı SW kaydını reddetti (ortam sınırı) |
| PWA manifest | IMPLEMENTED BUT UNVERIFIED | `src/app/manifest.ts`; build günlüğünde `/manifest.webmanifest` var. "Ana ekrana ekle" kurulumu denenmedi |
| Hata sayfası | IMPLEMENTED BUT UNVERIFIED | `src/app/error.tsx` (React hata sınırı). Bilinçli hatayla tetiklenip görülmedi |
| `/api/health` | VERIFIED WORKING | Yukarıdaki yanıt (yerel prod build) |
| Güvenlik başlıkları | IMPLEMENTED BUT UNVERIFIED | `next.config.ts`: nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy. Canlı yanıt başlığı bu belgede ölçülmedi |
| CSP (Content-Security-Policy) | MISSING | `next.config.ts`'te yok |
| Ölçüm (analytics) | PARTIALLY IMPLEMENTED | Kendi `analytics_events` tablosu, izin listesi, konum/yer/gezi/cevap alanları süzülür (`api/events/route.ts`). `/stats` yönetici anahtarıyla |
| Hata kaydı / izleme (Sentry vb.) | MISSING | Yok. Yalnız `console.error`. Deploy sonrası platform günlüğü kullanılabilir (Bilinmiyor: henüz deploy yok) |
| Otomatik test | VERIFIED WORKING | `npx vitest run`: 32 geçti, 5 atlandı (ana mühendis); bu belge yazılırken yeniden çalıştırıldığında +1 başarısız (venues). Atlanan 5 = Supabase entegrasyon testleri, `test:db` ile ayrı |
| tsc / eslint / prod build | VERIFIED WORKING | Ana mühendis: ikisi geçti, build 30 rota. Bu belge yeniden çalıştırmadı |
| CI (`.github/workflows/ci.yml`) | IMPLEMENTED BUT UNVERIFIED | Dosya var; hiçbir şey push edilmediği için hiç koşmadı. `next typegen` + tsc temiz bir `git archive` kopyasında geçti (ana mühendis) |
| Dockerfile / `.dockerignore` | IMPLEMENTED BUT UNVERIFIED | Dosyalar var. `docker build` doğrulanmadı: bu Mac'te Docker daemon çalışmıyor |
| Deploy (Vercel) | BLOCKED BY EXTERNAL CONFIGURATION | Deploy yapılmadı. Sedat'ın onayı ve Vercel hesabı gerekiyor |
| Canlı link | BLOCKED BY EXTERNAL CONFIGURATION | README: "henüz yok" |
| "Bize yaz" mesaj kutusu | Resend ile sunucudan iletilir (06d4958) | `RESEND_API_KEY`, `FEEDBACK_TO` |
| LLM / yapay zekâ üretimi | NOT APPLICABLE | Plan deterministik; model yok (README). NEXA T7 "W5 modeli" kararı Sedat'ta |
| Performans (LCP/INP/CLS, gecikme) | MISSING (ölçülmedi) | Bkz. [07](07-performance-report.md) |
| Gerçek kullanıcı testi / görüşmeler | HUMAN INPUT REQUIRED | Canlı link var (18.12), ama henüz gerçek kullanıcı denemedi ve görüşme yapılmadı; testleri Sedat, Codex ve agy yaptı (nexa-compliance T9, T5) |

## Belgeler

- NEXA uyum tablosu (T1–T12): [docs/nexa-compliance.md](../nexa-compliance.md). Yeniden yapılmadı.
- NEXA PDF'leri `/Users/sedatcoban/Downloads/` altında: `NEXA_Week_7_Tasks.pdf`, `NEXA_Week_6_Tasks.pdf` (proje klasöründe değil; bu belge PDF'i okumadı).
- **README eski (stale):** "Bilinen sınırlar" hâlâ "Veri deposu tek JSON dosyası… Supabase'e taşınmalı" diyor ve mimari şeması `store (.data/db.json)` gösteriyor. Gerçekte Supabase bağlı (bkz. `store.ts`). README'ye dokunulmadı.
- `.env.example` eksik: kodun okuduğu `ALLOW_FILE_STORE`, `DATA_DIR`, `DATA_FILE`, `VERCEL_GIT_COMMIT_SHA` orada yok. Bkz. [04](04-environments.md).
- README'deki yol haritası kutusu (`ROADMAP.md`) "Çevrimdışı okuma henüz yok" diyor; çevrimdışı okuma artık var. `ROADMAP.md` güncel değil.
