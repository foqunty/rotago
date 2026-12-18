> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 04 — Ortamlar ve ortam değişkenleri

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


Kaynak: `.env.example` (okundu) ve `process.env` kullanımlarının kodda taranması. Gerçek `.env*` dosyaları açılmadı. Hiçbir değer bu belgede yok.

## `.env.example` içindeki değişkenler

| Değişken | Ne işe yarar | Zorunlu mu | Kapsam | Sağlayıcı | Bağlı özellikler |
|---|---|---|---|---|---|
| `IYZICO_API_KEY` | iyzico API anahtarı | Ödeme için. İkisi birden yoksa ödeme kapalı (`paymentsEnabled()`) | Yalnız sunucu | iyzico (sandbox panel: Ayarlar → Firma Ayarları) | `/api/checkout` (503 "ödeme kapalı"), webhook, `health.payments` |
| `IYZICO_SECRET_KEY` | iyzico gizli anahtarı; yanıt ve webhook imzasında kullanılır | Ödeme için | Yalnız sunucu | iyzico | Checkout, `settle()`, webhook imzası |
| `IYZICO_BASE_URL` | iyzico API adresi. Varsayılan `https://sandbox-api.iyzipay.com` | Hayır (varsayılan sandbox) | Yalnız sunucu | iyzico | Sandbox / canlı geçişi. Canlı adres bu belgede yazılmadı: iyzico belgesinden teyit et |
| `APP_URL` | Herkese açık adres; iyzico callback bu adrese döner | Production'da evet. Yoksa istek adresi kullanılır | Yalnız sunucu | Kendi alan adımız | Callback yönlendirmeleri; production'da `https://` değilse ödeme açılmaz |
| `APP_SECRET` | Çerez sahipliği HMAC'i, `/stats` çerezi. En az 32 karakter | **Evet** (yoksa sahiplik hata verir) | Yalnız sunucu | Biz üretiriz (32+ bayt hex) | Gezi oluşturma, tüm sahiplik kontrolleri, `/stats` |
| `ADMIN_KEY` | `/stats` yönetici girişi | Hayır; yoksa `/stats` hiç açılmaz | Yalnız sunucu | Biz üretiriz | `/stats` |
| `RESEND_API_KEY` | "Bize yaz" mesajlarını e-postayla iletir (Resend) | Hayır | Yalnız sunucu | Resend | `src/lib/mail.ts`, `/api/feedback` |
| `FEEDBACK_TO` | "Bize yaz" mesajlarının gideceği adres; sitede görünmez | Hayır | Yalnız sunucu | Ekip | `src/lib/mail.ts` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje adresi | Production'da evet | Kodda yalnız sunucuda kullanılıyor; adı gereği derlemeye gömülebilir | Supabase | Depo seçimi, tüm veri |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Tarayıcı anahtarı | **Hayır. Kodda hiçbir yerde kullanılmıyor** | İstemci (kullanılmıyor) | Supabase | Yok. `.env.example` "hesap eklenince" diyor |
| `SUPABASE_SECRET_KEY` | Sunucunun Supabase erişimi (service role) | Production'da evet | **Yalnız sunucu. `NEXT_PUBLIC_` ile başlatma** | Supabase | Tüm okuma/yazma, RPC |

Depo seçimi: `NEXT_PUBLIC_SUPABASE_URL` **ve** `SUPABASE_SECRET_KEY` ikisi de doluysa Supabase.

## Kodun okuduğu ama `.env.example`'da olmayanlar

| Değişken | Nerede | Anlamı |
|---|---|---|
| `ALLOW_FILE_STORE` | `store.ts` | `1` ise production'da da dosya deposuna izin verir. Yoksa ve Supabase yoksa production hata verir. Vercel'de kullanma (dosya kaybolur) |
| `DATA_DIR` | `store.ts` | Dosya deposu klasörü (varsayılan `./.data`) |
| `DATA_FILE` | `scripts/import-db-json.mjs` | Dosya deposundan Supabase'e aktarmada kaynak dosya (varsayılan `.data/db.json`) |
| `VERCEL_GIT_COMMIT_SHA` | `api/health/route.ts` | Vercel kendisi koyar. `/api/health` yanıtında `version` olarak ilk 7 hane; yoksa `local` |
| `NODE_ENV` | birçok yer | Next ayarlar. `production` iken çerez `Secure`, service worker kayıtlı, depo koruması aktif |

Öneri: ilk dört değişkeni `.env.example`'a ekle (kod değişikliği olduğu için bu belge yapmadı).

## Derleme zamanı ve çalışma zamanı

- `NEXT_PUBLIC_*` değişkenleri Next.js'te derleme sırasında koda gömülür. Vercel'de build'den **önce** tanımlanmalı. Değişince yeniden build gerekir.
- Dockerfile build argümanı almıyor ve `.dockerignore` `.env*` dosyalarını dışlıyor. Bu yüzden imaja hiçbir anahtar gömülmez (eskiden Web3Forms için gereken `NEXT_PUBLIC_` anahtarı artık kullanılmıyor). Çalışma zamanında `--env-file` ile verilen sunucu değişkenleri (`APP_SECRET`, `SUPABASE_SECRET_KEY`, iyzico) kullanılır. `NEXT_PUBLIC_SUPABASE_URL`'in yalnız çalışma zamanında yeterli olup olmadığı **denenmedi**.
- Docker'da Supabase değişkenleri yoksa `/api/health` 503 verir. Bu bilerek böyle (production dosya deposunu reddeder). Docker daemon bu Mac'te çalışmadığı için `docker build` ve `docker run` doğrulanmadı.
- Yerel prod build'de (`next start`) depo `supabase`, `db:true` ile doğrulandı (ana mühendis).

## Ortam ayrımı planı

Durum: şu an yalnız **yerel** ortam var. Diğerleri planlanmış, kurulmadı.

| Ortam | Amaç | Uygulama | Veri (Supabase) | iyzico | Durum |
|---|---|---|---|---|---|
| Yerel (local) | Geliştirme | `npm run dev` | Dosya deposu **ya da** hosted Supabase (şu an hosted kullanılıyor) | Sandbox | Çalışıyor |
| Test (CI) | Otomatik test | GitHub Actions: tsc, lint, vitest, build | Yok (dosya deposu, ödeme kapalı) | Yok | Yazıldı, koşmadı |
| Preview | PR başına önizleme | Vercel preview deployment (planlanan) | Staging projesi | Sandbox | Planlanan, hesap gerekli |
| Staging | Canlıya yakın deneme | Vercel (planlanan) | **Ayrı** Supabase projesi | Sandbox | Planlanan. BLOCKED: deploy onayı ve hesap |
| Production | Gerçek kullanıcı | Vercel (planlanan) | **Ayrı** Supabase projesi | Canlı (henüz yok) | Planlanan. Bkz. [10](10-final-engineering-report.md) |

Kurallar:
1. Her ortamın kendi `APP_SECRET`'i ve `SUPABASE_SECRET_KEY`'i olur; ortamlar arası paylaşılmaz.
2. Production'da iyzico canlı anahtar, staging ve preview'da sandbox anahtar.
3. Preview ve staging'de `ADMIN_KEY` farklı olur.
4. Production verisi hiçbir zaman yerel makineye kopyalanmaz.
5. Değişkenler Vercel panelinde ortam başına tanımlanır; repoya yazılmaz. Gerçek `.env*` dosyaları hem `.gitignore` (`.env*`, `!.env.example`) hem `.dockerignore` tarafından dışlanır (ikisi de okundu).
6. Sandbox ve canlı arasında geçişte `IYZICO_BASE_URL`, API ve secret anahtarı birlikte değişir.
