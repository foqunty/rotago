> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 08 — Teknoloji kapsam tablosu

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


GPT'nin sorduğu her teknoloji için tek satır. Karar etiketleri: ALREADY IMPLEMENTED · IMPLEMENTED NOW · IMPROVED · PROVIDED BY EXISTING PLATFORM · DEFERRED · NOT APPLICABLE · BLOCKED.

Sınıflandırma notları:
- **PyCharm** bir IDE'dir (Python editörü), uygulama teknolojisi değil. Proje TypeScript.
- **Git cherry-pick** bir git komutudur, ürün bileşeni değil.
- **QPS** ve **Throughput** metriktir, teknoloji değil.
- "IMPLEMENTED NOW" = bu çalışma turunda eklenen: çevrimdışı service worker, PWA manifest, `/api/health`, hata sayfası, istek sınırı, CI dosyası, Dockerfile.
- "Doğrulandı" yalnız gerçekten koşturulan şey için yazıldı. "Ana mühendis" = bu belgenin yazarı yeniden koşturmadı.

| Technology | Purpose | Existing State | Decision | Implementation Evidence | Verification | Future Trigger |
|---|---|---|---|---|---|---|
| Kubernetes | Çok konteyneri yönetmek | Yok | DEFERRED | — | — | Birden çok servis ve kendi altyapı işletimi. Bkz. [05](05-scalability-roadmap.md) |
| Docker | Uygulamayı taşınabilir imaja koymak | Yok idi | IMPLEMENTED NOW | `Dockerfile`, `.dockerignore` (3 aşamalı, `node:22-alpine`, kullanıcı `node`, `HEALTHCHECK`) | **Doğrulanmadı:** bu Mac'te Docker daemon çalışmıyor, `docker build` koşmadı. Çalışmak için `--env-file` gerekir; Supabase env'i yoksa health 503 (bilerek) | Hosting Vercel dışına çıkarsa |
| Amazon S3 | Dosya/nesne depolama | Yok. Fotoğraflar `public/photos` içinde | NOT APPLICABLE | — | — | Kullanıcı dosya yüklerse veya fotoğraflar repodan çıkarsa |
| FTP | Dosya aktarımı | Yok | NOT APPLICABLE | — | — | Yok; Vercel/Git ile deploy |
| Git cherry-pick | Tek commit'i başka dala almak (git komutu) | Kullanılmadı | NOT APPLICABLE | — | — | Üretimde acil düzeltmeyi başka dala taşımak gerekirse |
| Staging | Canlıya yakın deneme ortamı | Yok | BLOCKED | Plan: [04](04-environments.md) | — | Deploy onayı ve hesap (Sedat) |
| Amazon SQS | Yönetilen kuyruk | Yok | DEFERRED | — | — | Yavaş işleri istek dışına almak gerekirse |
| Cloud Computing | Bulutta çalıştırma | Veri bulutta (hosted Supabase). Uygulama deploy edilmedi | PROVIDED BY EXISTING PLATFORM | Supabase kullanımda; Vercel planlanan | Supabase: `test:db` 5 geçti, health ok (ana mühendis). Vercel: yok | Deploy |
| Containerisation | Uygulamayı konteynerde paketlemek | Docker ile aynı | IMPLEMENTED NOW | `Dockerfile` | Doğrulanmadı (yukarıdaki gibi) | Docker satırı |
| CI/CD | Her değişiklikte otomatik kontrol ve dağıtım | Yok idi | IMPLEMENTED NOW (CI). CD: BLOCKED | `.github/workflows/ci.yml`: `npm ci`, `next typegen` + `tsc`, lint, vitest, build, `npm audit --audit-level=high --omit=dev` | **Hiç koşmadı** (git uzak deposu yok, push yok). `typegen`+`tsc` temiz bir `git archive` kopyasında geçti (ana mühendis) | Push onayı; CD için Vercel hesabı |
| WebSockets | Anlık çift yönlü iletişim | Yok | DEFERRED | — | — | Ortak düzenleme / canlı güncelleme özelliği |
| Encryption | Veriyi korumak | Sahiplik çerezi HMAC-SHA256 ile özetlenir; production'da `Secure` çerez; iyzico imzaları HMAC. İletişim şifrelemesi (TLS) ve disk şifrelemesi sağlayıcıda | ALREADY IMPLEMENTED (uygulama düzeyi). TLS/disk: PROVIDED BY EXISTING PLATFORM | `session.ts`, `iyzico.ts` | HMAC ve imza birim testleri geçti. TLS ve disk şifrelemesi **doğrulanmadı** (deploy yok; Supabase tarafı belge okunmadı) | Deploy; KVKK denetimi |
| Firewall | Ağ/uygulama katmanı koruması | Yok (bizde) | PROVIDED BY EXISTING PLATFORM | Vercel fiyat sayfası WAF'ı listeler (Hobby'de en fazla 3 özel kural, 10 IP engeli) | Yapılandırılmadı, **Doğrulanmadı** | Deploy sonrası kötüye kullanım görülürse |
| TensorFlow | Makine öğrenmesi | Yok. Plan deterministik | NOT APPLICABLE | `engine.ts` model çağırmaz | — | Model tabanlı öneri kararı (NEXA T7, Sedat'ın kararı) |
| Database | Kalıcı veri | Supabase Postgres | ALREADY IMPLEMENTED | `supabase/migrations/20261215000000_init.sql`, `store-supabase.ts` | `test:db` 5 geçti (ana mühendis) | — |
| Kafka | Olay akışı | Yok | DEFERRED | — | — | Olay hacmi doğrudan insert'i aşarsa |
| RabbitMQ | Mesaj kuyruğu | Yok | DEFERRED | — | — | SQS ile aynı |
| Serverless | İsteğe göre çalışan fonksiyonlar | Uygulama durumsuz; rotalar Next.js route handler | PROVIDED BY EXISTING PLATFORM | `src/app/api/**` | Deploy yok; **Doğrulanmadı** | Deploy |
| AWS Lambda | AWS'te fonksiyon | Doğrudan kullanılmıyor | NOT APPLICABLE | — | — | Vercel yerine AWS'e geçilirse |
| Optimisation | Hız/boyut iyileştirme | Leaflet tembel yüklenir; `venues.json` bir kez ayrıştırılıp bellekte tutulur | ALREADY IMPLEMENTED (kısmen) | `TripMap.tsx`, `venues.ts` | Paket boyutu ölçüldü ([07](07-performance-report.md)); hız etkisi ölçülmedi. Görsel optimizasyonu yapılmadı | Ölçümde darboğaz çıkarsa |
| Git | Sürüm kontrolü | Kullanılıyor, dal `main` | ALREADY IMPLEMENTED | `git log` | — | — |
| GitHub | Uzak depo, CI barındırma | **Uzak depo tanımlı değil** (`git remote -v` boş) | BLOCKED | CI dosyası hazır | — | Sedat'ın onayı ve repo |
| PyCharm | Python IDE'si | Kullanılmıyor (proje TypeScript) | NOT APPLICABLE | — | — | Yok |
| DynamoDB | AWS anahtar-değer veritabanı | Yok | NOT APPLICABLE | — | — | Postgres'le karşılanamayan erişim kalıbı çıkarsa |
| Sharding | Veriyi çok DB'ye bölmek | Yok | DEFERRED | — | — | Tek DB yazma kapasitesi dolarsa |
| Deployments | Canlıya çıkarma | Hiç deploy yok | BLOCKED | `/api/health` hazır | — | Sedat'ın onayı ve Vercel hesabı |
| Embedded Database | Uygulamayla gömülü DB | Yerelde JSON dosya deposu (`.data/db.json`); gerçek gömülü DB (SQLite vb.) değil | ALREADY IMPLEMENTED (yalnız geliştirme yedeği) | `store.ts` | `data.test` dışında dosya deposu için ayrı test bilinmiyor. Production'da kapalı | — |
| Rate Limiting | Kötüye kullanımı sınırlamak | Yok idi | IMPLEMENTED NOW | `ratelimit.ts`: feedback 5/10 dk, events 120/dk, replace 30/10 dk, checkout 10/10 dk (+ yeni `places` 30/dk, commit edilmedi); gezi 3/gün/çerez (DB) | feedback 6. istek 429 + `Retry-After: 600` (ana mühendis); `ratelimit.test.ts` geçti. Sınırlama instance başına | Gerçek trafikle deploy → dağıtık sınırlayıcı |
| Caching | Tekrarı ucuza getirmek | Yok idi | IMPLEMENTED NOW (istemci/SW). Sunucu: DEFERRED | `public/sw.js` (statik/foto önbellek öncelikli; sayfa ve gezi API ağ öncelikli) | Playwright ile doğrulandı (ana mühendis) | Gecikme ölçümü |
| Partitioning | Büyük tabloyu bölmek | Yok | DEFERRED | — | — | `analytics_events` milyonlara ulaşırsa |
| Throughput | Birim zamanda işlenen iş (metrik) | Ölçülmedi | NOT APPLICABLE (metrik) | — | Ölçülmedi | Yük testi ([07](07-performance-report.md)) |
| RPC | Uzak prosedür çağrısı | Servisler arası RPC yok. Postgres fonksiyonları `rpc()` ile çağrılır | ALREADY IMPLEMENTED (yalnız DB fonksiyonu) | `grant_order`, `delete_owner` | `test:db` (ana mühendis) | Ayrı servis çıkarsa |
| Error Logging | Hataları kaydetmek | Yalnız `console.error` ve kullanıcıya hata sayfası | DEFERRED (kayıt servisi). Hata sayfası: IMPLEMENTED NOW | `src/app/error.tsx` | Hata sayfası bilinçli hatayla **denenmedi** | İlk gerçek kullanıcı; Sentry veya benzeri |
| QPS | Saniyedeki istek (metrik) | Ölçülmedi | NOT APPLICABLE (metrik) | — | Ölçülmedi | Yük testi |
| Load Balancer | Trafiği dağıtmak | Yok (bizde) | PROVIDED BY EXISTING PLATFORM | Vercel fiyat sayfasında "Traffic Load Balancing" | Deploy yok | Kendi sunucuya geçersek |
| Proxy | Aracı sunucu | Yok (bizde). Kod, host proxy'nin koyduğu `x-real-ip`'e güvenir | PROVIDED BY EXISTING PLATFORM | `ratelimit.ts` `clientKey` | `ratelimit.test.ts` (başlık önceliği). Vercel'de gerçek davranış **doğrulanmadı** | Docker/başka host'ta güvenilir proxy şartı |
| Long Polling | HTTP ile anlık güncelleme | Yok | NOT APPLICABLE | — | — | WebSocket mümkün değilse |
| Short Polling | Periyodik sorgu | Yok | NOT APPLICABLE | Ödeme sonucu yönlendirmeyle döner | — | Webhook gecikirse durum sorgusu |
| Availability | Hizmetin ayakta kalması | Sağlık ucu, çevrimdışı okuma, hata sayfası | IMPLEMENTED NOW (parçalar). SLA yok | `api/health/route.ts`, `sw.js`, `error.tsx` | Health 200 yolu ve çevrimdışı doğrulandı (ana mühendis). Uptime ölçülmedi | Gerçek kullanıcı; uptime izleyici |
| Supabase | Barındırılan Postgres + API | Kullanımda (yalnız Postgres/REST; Auth/Storage/Realtime yok) | ALREADY IMPLEMENTED | `store-supabase.ts` | `test:db` 5 geçti (ana mühendis) | — |
| PostgreSQL | İlişkisel veritabanı | Supabase üzerinden | ALREADY IMPLEMENTED | migration | `test:db` | — |
| PostGIS | Coğrafi sorgu | Yok; koordinatlar JSON'da | DEFERRED | Migration'da uzantı yok | — | Mekânlar tabloya taşınıp yakınlık sorgusu gerekirse ([02](02-supabase.md)) |
| Redis | Hızlı paylaşımlı bellek | Yok | DEFERRED | — | — | Dağıtık istek sınırı / paylaşımlı önbellek (Upstash vb.) |
| Authentication | Kimlik doğrulama | Yok, bilerek. Anonim çerez sahipliği | DEFERRED (gerekçeli) | Bkz. [03](03-security-and-privacy.md) | — | Cihazlar arası erişim veya paylaşım talebi |
| Authorization | Yetkilendirme | Her gezi rotasında sahiplik kontrolü; paket kilidi sunucuda | ALREADY IMPLEMENTED | `session.ts`, `view.ts`, rotalar | README kırma testi: 11 deneme engellendi (kendi `curl` testimiz) | — |
| Row Level Security | Satır düzeyi erişim | 5 tabloda açık, policy yok | ALREADY IMPLEMENTED | migration | Migration okundu; anon anahtarla ret **denenmedi** | RLS reddini gerçek istekle dene |
| Monitoring | Sistemi izlemek | Yalnız `/api/health` | IMPLEMENTED NOW (yalnız sağlık ucu). Uptime izleyici ve uyarı: DEFERRED | `api/health/route.ts` | Yerel prod build'de doğrulandı (ana mühendis) | Deploy |
| Observability | İç durumu gözlemlemek | Yok (log/iz/metrik toplama yok) | DEFERRED | — | — | İlk gerçek kullanıcı |
| Analytics | Kullanım ölçümü | Kendi `analytics_events` tablosu; izin listesi; gizlilik süzgeci; `/stats` | ALREADY IMPLEMENTED | `api/events/route.ts`, `stats/page.tsx`, `client.ts` | Supabase testinde olay yazma geçti (ana mühendis). Gerçek kullanıcı verisi yok | Canlı link |
| Backups | Veri kaybına karşı kopya | Supabase planına bağlı: Pro ve üstü günlük; Free'de belgelenmemiş | PROVIDED BY EXISTING PLATFORM (plana bağlı) | [06](06-reliability-and-recovery.md) | Geri yükleme **denenmedi** | Canlıdan önce Pro veya düzenli `db dump` |
| Disaster Recovery | Felaketten dönüş planı | Yazılı plan [06](06-reliability-and-recovery.md)'da; prova yok | DEFERRED | 06 | Prova yok | Gerçek ödeme verisi |
| PWA | Kurulabilir web uygulaması | Manifest + service worker | IMPLEMENTED NOW | `src/app/manifest.ts`, `public/sw.js` | Manifest build'de var; **kurulum denenmedi**. Yalnız SVG simge (`sizes: any`) | Mobilde kurulum testi; PNG simgeler |
| Offline Support | İnternetsiz okuma | Var | IMPLEMENTED NOW | `public/sw.js`, `components/Offline.tsx` | Playwright Chromium, yerel prod build: ağ kapalı → plan, 4 durak, "İnternet yok" bandı; hiç açılmamış sayfa 503 mesajı (ana mühendis). Yerleşik tarayıcı SW'yi reddetti. Safari/iOS denenmedi | Gerçek kullanıcı geri bildirimi |
| API Documentation | API'yi belgelemek | OpenAPI yok. Aşağıdaki tablo elle derlendi | DEFERRED (OpenAPI). Elle tablo: IMPLEMENTED NOW | Aşağıdaki "API uç noktaları" | Tablo koddan okundu; denenmedi | Dış tüketici veya ekip büyürse |
| Automated Testing | Otomatik test | Vitest: 38 test (32 geçti, 5 atlandı, 1 başarısız bu oturumda) | ALREADY IMPLEMENTED | `src/lib/*.test.ts` | `npx vitest run` (bu belgenin yazarı iki kez koşturdu: 1 başarısız `venues.test.ts`). Tarayıcı/E2E testi yok | CI'da ilk koşu |

## API uç noktaları (koddan)

| Yöntem ve yol | Ne yapar | Erişim | Sınır |
|---|---|---|---|
| `POST /api/trips` | Gezi üretir; rıza şart | Anonim çerez oluşturur/kullanır | 3 gezi/gün/çerez (DB) |
| `GET /api/trips/:id` | Gezi görünümü (ödeme yoksa yalnız 1. gün) | Yalnız sahibi | — |
| `POST /api/trips/:id/replace` | Durak değiştir / geri al | Yalnız sahibi | 30 / 10 dk / IP; en fazla 10 değişiklik |
| `GET /api/trips/:id/calendar` | `.ics` dosyası | Sahibi + takvim paketi (yoksa 402) | — |
| `POST /api/checkout` | iyzico ödeme sayfası başlatır | Yalnız sahibi | 10 / 10 dk / IP |
| `POST /api/payment/callback` | iyzico dönüşü; `settle(token)` | iyzico tarayıcıyı yönlendirir; gövdeye güvenilmez | — |
| `POST /api/payment/webhook` | iyzico bildirimi; V3 imza | İmza doğrulanır (hesapta özellik açık olmalı) | Gövde ≤ 16 KB |
| `POST /api/events` | Ölçüm olayı | Anonim; izin listesi | 120 / dk / IP |
| `POST /api/feedback` | Anonim mesaj | Anonim | 5 / 10 dk / IP |
| `DELETE /api/me` | "Verimi sil" | Çerez sahibi | — |
| `GET /api/health` | Sağlık ve depo durumu | Herkese açık, gizli bilgi yok | — |
| `GET /api/places` | Overpass ile yer arama (yeni, commit edilmedi) | Anonim | 30 / dk / IP |
