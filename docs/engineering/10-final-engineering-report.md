> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 10 — Nihai mühendislik raporu

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


Tarih: 16.12.2026. Önce hükümler, sonra 25 bölüm. Önce başarısızlıklar.

## Hükümler

| Hüküm | Sonuç | Neden |
|---|---|---|
| LOCAL DEVELOPMENT READY | **PARTIAL** | Uygulama yerelde çalışır; build, tsc ve lint geçti (ana mühendis). Ama çalışma ağacında `npx vitest run` **1 başarısız** veriyor (`venues.test.ts`, bkz. §16). Başarısızlık commit edilmemiş mekân verisi işinden geliyor. Düzelince PASS. Commit edilmiş durum (HEAD) için ana mühendis "32 geçti, 5 atlandı" bildirdi |
| DEMO READY | **PARTIAL** | Plan, paywall, sandbox ödeme ve çevrimdışı kod olarak hazır. Ama **deploy yok, canlı link yok**, gerçek kullanıcı ve görüşme yok (NEXA T5, T9), Web3Forms anahtarı yok, Supabase Free proje 1 hafta etkinlik olmazsa duraklar |
| STAGING READY | **BLOCKED** | Ayrı ortam kurulmadı. Deploy onayı ve Vercel hesabı yok. Git uzak deposu yok, CI hiç koşmadı |
| PRODUCTION READY | **FAIL** | Ödeme yalnız iyzico sandbox (gerçek para yok). Canlı iyzico üye iş yeri yok (**BLOCKED**). Webhook imzası iyzico tarafında açılmadı. Vercel Hobby ticari kullanıma izin vermiyor (Pro gerekir). CSP yok. İstek sınırı instance başına. Hata izleme yok. Yedek/geri yükleme provası yok. Mesafeli satış sözleşmesi ve iade şartları sayfaları yok. Yük testi yok |

## 1. Yönetici özeti

RotaGo; İstanbul için hesapsız, deterministik gezi planı üreten Next.js uygulaması. İlk gün ücretsiz, kalan günler paywall arkasında; iyzico yalnız sandbox. Veri Supabase Postgres'te. Bu turda çevrimdışı okuma, PWA manifest, sağlık ucu, hata sayfası, istek sınırı, CI dosyası ve Dockerfile eklendi; Codex incelemesinden sonra bunlar düzeltildi.

Doğrulanan: birim testler (32 geçti), Supabase entegrasyon testi (5 geçti), `/api/health` yerel prod build'de, çevrimdışı okuma Playwright Chromium'da, feedback'te 429.
Doğrulanmayan: deploy, CI koşusu, `docker build`, performans, gerçek kullanıcı, RLS'in anon anahtarla reddi, geri yükleme.
Üretim için engeller §21'de.

## 2. Başlangıçtaki proje durumu

Git geçmişinden (altyapı commit'i `6cf29b3`'ten önce): plan motoru, 10 ekranlık wizard, paywall, iyzico sandbox akışı, Supabase deposu (`store-supabase.ts`, migration), analytics, `/stats`, KVKK sayfası, mekân verisi, durak değiştirme. Çevrimdışı okuma, sağlık ucu, hata sayfası, istek sınırı, CI ve Docker yoktu. README bu noktada eskimiş (hâlâ JSON dosya deposunu anlatıyor).

## 3. Önceden çalışan özellikler

Ayrıntı: [00](00-current-state-audit.md). Özet: plan motoru (testli), sunucu tarafı kilit (`view.ts`), sunucuda fiyat, ödeme doğrulama ve idempotent onay, Supabase deposu, veri silme, olay izin listesi, anonim sahiplik. Kanıt: ilgili vitest dosyaları, `test:db`, README'deki 11 denemelik kırma testi.

## 4. Tespit edilen eksiklikler

- Çevrimdışı okuma yoktu (ROADMAP "henüz yok" diyordu).
- Sağlık ucu, hata sayfası, istek sınırı, CI, Dockerfile yoktu.
- CSP yok (hâlâ).
- Hata izleme/gözlemlenebilirlik yok (hâlâ).
- Performans ölçümü yok (hâlâ).
- `.env.example` kodun okuduğu 4 değişkeni içermiyor, bir değişkeni (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) kullanılmadığı hâlde listeliyor.
- README ve ROADMAP eski.
- Mesafeli satış sözleşmesi / iade şartları sayfası yok (iyzico başvurusu bunu ister, [09](09-cost-analysis.md)).

## 5. Düzeltilen hatalar

Commit mesajlarından:

| Commit | İçerik |
|---|---|
| `b1229c3` | Codex bulguları: durak değiştirme ödemeyi ezmez (`updatePlan`), yalnız yemekli gün satılmaz, boş planda paywall yok, olaylar izin listesinde |
| `91510ee` | Durak değiştirme koşullu kaydedilir; okuma-yazma arasında ödeme gelirse 409 |
| `af1e011` | Fiyat açığı: ödeme anında plan fiyatı yeniden kontrol edilir; ödenmiş plan, ödenen gün sayısını aşamaz |
| `7b2b964` | Fiyat dolu gün sayısına göre; eski fiyatlı link yeniden kullanılmaz; takvime yükseltme yalnız fark |
| `a018329` | İstek sınırı: proxy'nin koyduğu IP; sıfırlama yerine en eskiyi atma; veri silmede önbellek temizleme |
| `ed4fae0` | Codex düzeltmeleri: SW yalnız plan sayfalarını saklar, 404'te kopyayı siler, durak değişince kopya yenilenir; CI'da `next typegen`; LRU sınır |

Bunların hepsinin test kanıtı aynı seviyede değil; kanıtlar [03](03-security-and-privacy.md) tablosunda.

## 6. Yeni eklenen özellikler

Commit `6cf29b3`, `a018329`, `ed4fae0`:
- Service worker ile çevrimdışı plan (`public/sw.js`, `components/Offline.tsx`)
- PWA manifest (`app/manifest.ts`)
- `GET /api/health`
- Hata sayfası (`app/error.tsx`)
- İstek sınırı: feedback, events, replace, checkout
- CI dosyası (`.github/workflows/ci.yml`), `Dockerfile`, `.dockerignore`

Commit edilmemiş (süren iş, bu belge doğrulamadı): `GET /api/places` (Overpass), `src/lib/providers/`, `provinces.ts`, `taxonomy.ts`, mekân verisi değişiklikleri.

## 7. Supabase bağlantı durumu

Bağlı ve çalışıyor: `test:db` 5 geçti; health `store:"supabase", db:true` (ana mühendis). Yerel geliştirme de hosted Supabase'e bağlanıyor. Ayrıntı ve eksikler: [02](02-supabase.md). Free plan: 1 hafta etkinlik yoksa duraklama, otomatik yedek belgelenmemiş.

## 8. Database ve PostGIS durumu

5 tablo: `trips`, `payment_orders`, `payment_events`, `analytics_events`, `feedback`; 2 fonksiyon: `grant_order`, `delete_owner`; RLS hepsinde açık, policy yok. **PostGIS yok** (migration'da uzantı ve geometri sütunu yok); koordinatlar JSON'da. GPT'nin istediği 21 tablodan yalnız `trips` ve `feedback` var; geri kalanı neden yok: [02](02-supabase.md).

## 9. Güvenlik ve gizlilik durumu

Ayrıntı: [03](03-security-and-privacy.md). Kimlik doğrulama bilerek ertelendi (hesapsız plan ürün ilkesi). Sahiplik anonim çerez + HMAC. Kalan riskler: CSP yok, bellek içi istek sınırı, durak değiştirmeyle kilitli yer adı görünebilir (kabul edildi), `/stats` girişinde deneme sınırı yok, olaylar için saklama süresi yok, KVKK metni hukukçuya gösterilmedi.

## 10. API entegrasyonları

| Entegrasyon | Durum |
|---|---|
| iyzico (Checkout Form) | Sandbox. Callback ve imza kodu var; uçtan uca sandbox ödeme bu belgede doğrulanmadı. Webhook imzası iyzico hesabında açılmalı (BLOCKED BY EXTERNAL CONFIGURATION) |
| Supabase | Çalışıyor |
| OpenStreetMap karoları | Haritada kullanılıyor, atıf var, önbelleğe alınmaz |
| Overpass API | Yeni `/api/places`, commit edilmemiş, doğrulanmadı |
| Web3Forms | Kod var, anahtar yok (BLOCKED) |
| Google / Apple Haritalar | Yol tarifi bağlantısı; API değil |
| Rota sağlayıcısı, LLM | Yok (NOT APPLICABLE / MISSING) |

## 11. Performans sonuçları

Yalnız paket boyutu ölçüldü: ilk yükleme JS'i rota başına 585–611 KB (sıkıştırılmamış), `public/photos` 28,5 MB (25 JPG). Lighthouse, LCP/INP/CLS, gecikme, QPS: **Ölçülmedi**. Ayrıntı ve yöntem: [07](07-performance-report.md).

## 12. CI/CD ve deployment durumu

CI dosyası yazıldı (`npm ci`, `next typegen` + `tsc`, lint, vitest, build, `npm audit`). **Hiç koşmadı**: git uzak deposu yok, push yok. `typegen` + `tsc` temiz bir `git archive` kopyasında geçti (ana mühendis). Deploy yok. CD yok. Plan: GitHub → CI → Vercel ([01](01-architecture.md) §7).

## 13. Docker ve cloud altyapısı

`Dockerfile` ve `.dockerignore` yazıldı. **`docker build` doğrulanmadı** (Docker daemon bu Mac'te çalışmıyor). Çalışma için `--env-file` gerekir; Supabase değişkeni yoksa health bilerek 503 verir. Cloud: veri Supabase'te (hosted); uygulama için Vercel planlanan, hesap ve onay yok.

## 14. Kullanılan agent, skill ve MCP araçları

Yalnız gerçekten kullanılanlar:
- Ana mühendis: Claude Opus (kod, test, doğrulama).
- Bu belgeleri yazan docs alt ajanı: Claude Sonnet. Bu belge için fiyat sayfalarını Firecrawl MCP ile okudu ve bir "advisor" incelemesi aldı.
- Codex CLI: altyapı commit'lerinin incelemesi (`ed4fae0` mesajı "Codex düzeltmeleri"); önceki turlarda da inceleme.
- agy (Antigravity): önceki turlarda inceleme ve rakip karşılaştırması (commit `f205ce4` "agy önerisi").
- Playwright MCP: çevrimdışı testi (Chromium, yerel prod build).
- Claude'un yerleşik tarayıcısı: kullanıldı; service worker kaydını reddetti (ortam sınırı).
- security-review eklentisi: arka planda güvenlik incelemesi. Çıktısı bu belgede ayrıca değerlendirilmedi.

Başka araç kullanıldığı iddia edilmiyor.

## 15. Test sonuçları

| Test | Sonuç | Kim koşturdu |
|---|---|---|
| `npx vitest run` (HEAD, ana mühendis) | 32 geçti, 5 atlandı | Ana mühendis |
| `npx vitest run` (çalışma ağacı, 16.12.2026 00:59 ve 01:06) | 32 geçti, **1 başarısız**, 5 atlandı (38 test, 10 dosya) | Bu belgenin yazarı |
| `npm run test:db` (gerçek Supabase) | 5 geçti | Ana mühendis |
| `tsc`, `eslint` | Geçti | Ana mühendis |
| Production build | Geçti, build günlüğünde 30 rota | Ana mühendis |
| `next typegen` + `tsc`, temiz `git archive` | Geçti | Ana mühendis |
| `/api/health`, yerel prod build | `{"ok":true,"store":"supabase","db":true,"payments":true}` | Ana mühendis |
| Çevrimdışı (Playwright Chromium) | Plan, 4 durak, "İnternet yok" bandı; hiç açılmamış sayfada 503 mesajı | Ana mühendis |
| feedback 6. istek | 429 + `Retry-After: 600` | Ana mühendis |
| README kırma testi | 11 deneme engellendi | Önceki tur, `curl` |

Atlanan 5 test = Supabase entegrasyon testleri (`test:db` ile ayrı).

## 16. Başarısız testler

`src/lib/venues.test.ts` › "has unique ids, a source and city for every row, coords inside Türkiye and stars only 1-5":
- Hata: `expected undefined to be truthy` (satır 14, `expect(v.city).toBeTruthy()`).
- Neden (gözlem): test dosyası çalışma ağacında değiştirilmiş (artık `city` ve Türkiye geneli koordinat istiyor); `src/data/venues.json` 15.840 satırın hepsinde `city` alanı yok (ilk satır `district: 'Fatih'`, `city` yok). Veri henüz yeni biçimle yeniden üretilmemiş görünüyor.
- Durum: commit edilmemiş değişiklik (`venues.test.ts`, `venues.ts`, `refresh-venues.mjs`, `Venues.tsx` modified). Bu belge düzeltmedi, kodda değişiklik yapmadı.
- Dikkat: CI'ya push edilirse bu hâliyle CI'daki vitest adımı kırmızı olur.

## 17. Doğrulanamayan özellikler

- Vercel/CI/Docker çıktıları (hiçbiri koşmadı veya koşamadı).
- Sandbox'ta uçtan uca ödeme (bu belge çalıştırmadı).
- Webhook (iyzico hesabında imza özelliği kapalı).
- RLS'in anon/publishable anahtarla reddi.
- PWA kurulabilirliği; Safari/iOS çevrimdışı.
- Hata sayfasının canlı tetiklenmesi.
- Başlıkların canlı yanıtta görünmesi, `x-real-ip` davranışı Vercel'de.
- Yedekten geri yükleme, rollback.
- Performans (tümü).
- `npm audit` sonucu.
- KVKK metninin hukuki yeterliliği.
- `/api/places` (yeni).
- Vercel Hobby'nin sandbox demosuna uygulanıp uygulanmayacağı.

## 18. Eksik API anahtarları ve yapılandırmalar

`.env*` dosyaları açılmadı; hangi değişkenlerin dolu olduğu bu belgeye göre bilinmiyor. Health yanıtı yerelde Supabase ve ödemenin etkin olduğunu gösterdi. Eksik/dış yapılandırma:
- iyzico **canlı** üye iş yeri ve anahtarlar (yok); webhook imzası özelliği (iyzico'dan istenmeli).
- `RESEND_API_KEY`, `FEEDBACK_TO` ("Bize yaz" iletimi; Web3Forms kaldırıldı).
- Vercel hesabı, proje, ortam değişkenleri.
- Production `APP_URL` (https).
- GitHub uzak deposu.
- Staging/production için ayrı Supabase projeleri.
Tam liste: [04](04-environments.md).

## 19. Tahmini aylık maliyetler

Ayrıntı ve kaynaklar: [09](09-cost-analysis.md). Okunan sabit planlar: Vercel Pro 20 USD/ay (canlı ödeme için gerekli, Hobby ticari kullanıma izin vermez), Supabase Pro 25 USD/ay. Sabit taban canlıda yaklaşık **45 USD/ay** (vergi hariç); dev ve sandbox demo 0 USD. Kullanıma bağlı kalemler ve iyzico komisyonu: ölçülmedi/bilinmiyor. Yapay zekâ maliyeti yok.

## 20. Demo hazırlık durumu

PARTIAL. Hazır: plan, paywall, sandbox ödeme, çevrimdışı, veri silme. Eksik: canlı link (Sedat onayı + Vercel), gerçek kullanıcı, görüşmeler, Web3Forms, Sedat'ın kendi sözleriyle yeniden yazması (tüm belgeler "Taslak — yapay zekâ"). Demo öncesi: Supabase projesini uyandır, venues testini düzelt, canlı sayfayı elle gez.

## 21. Production hazırlık durumu

FAIL (bkz. hükümler). Üretim için zorunlu: canlı iyzico, Vercel Pro, webhook imzası, dağıtık istek sınırı, CSP, hata izleme, yedek ve geri yükleme provası, mesafeli satış sözleşmesi ve iade sayfaları, hukuki KVKK incelemesi, yük testi.

## 22. Ertelenen teknolojiler ve gerekçeleri

| Teknoloji | Gerekçe | Tetikleyici |
|---|---|---|
| Supabase Auth / hesap | Ürün farkı "hesapsız plan"; rakiplerde hesap duvarı en büyük şikâyet | Cihazlar arası erişim/paylaşım talebi |
| PostGIS | Yakınlık sorgusu DB'de yapılmıyor | Mekânlar tabloya taşınırsa |
| Redis / dağıtık sınırlayıcı | Henüz trafik yok | Gerçek trafikle deploy |
| Kubernetes, Kafka, RabbitMQ, SQS, DynamoDB, sharding, WebSockets | Bugünkü ihtiyaç yok | [05](05-scalability-roadmap.md) tetikleyicileri |
| Gerçek rota sağlayıcısı | Kuş uçuşu × 1,3 "tahmin" olarak etiketli | Kullanıcı geri bildirimi |
| LLM | Plan deterministik; sayı uydurma riski | Sedat'ın W5 model kararı (NEXA T7) |
| Hata izleme (Sentry vb.) | Henüz canlı yok | İlk gerçek kullanıcı |

## 23. Değiştirilen dosyalar

Altyapı commit'leri (`git show --stat`):
- `6cf29b3` (16 dosya): `.dockerignore`, `.github/workflows/ci.yml`, `Dockerfile`, `public/sw.js`, `src/app/api/{checkout,events,feedback,health}/route.ts`, `src/app/api/trips/[id]/replace/route.ts`, `src/app/error.tsx`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/components/{DeleteData,Offline}.tsx`, `src/lib/ratelimit.ts`, `src/lib/ratelimit.test.ts`
- `a018329` (3 dosya): `DeleteData.tsx`, `ratelimit.ts`, `ratelimit.test.ts`
- `ed4fae0` (6 dosya): `ci.yml`, `Dockerfile`, `public/sw.js`, `src/app/trips/[id]/page.tsx`, `DeleteData.tsx`, `ratelimit.ts`

Commit edilmemiş (ana mühendis): `scripts/refresh-venues.mjs`, `src/app/explore/Venues.tsx`, `src/lib/venues.ts`, `src/lib/venues.test.ts`, `src/app/api/places/`, `src/lib/providers/`, `src/lib/provinces.ts`, `src/lib/taxonomy.ts`.

Bu docs turu: yalnız `docs/engineering/00`–`10` (11 dosya) eklendi. Kod değiştirilmedi, commit yapılmadı, `.env*` açılmadı.

## 24. Kullanıcı tarafından yapılması gerekenler

1. Vercel'e deploy onayı ve hesap; canlı ödeme planlanıyorsa Pro kararı.
2. GitHub deposu açıp push onayı (CI'nın ilk koşusu için); önce `venues.test.ts` kırmızısı giderilmeli.
3. iyzico: canlı üye iş yeri başvurusu; webhook imza özelliğini açtırmak (entegrasyon@iyzico.com, README'ye göre).
4. Mesafeli satış sözleşmesi ve iade şartları sayfaları için metin (hukukçu).
5. Web3Forms anahtarı (kendi e-postasıyla).
6. Supabase: Pro'ya geçiş veya düzenli `db dump`; staging/production için ayrı projeler.
7. Docker Desktop'ı açıp `docker build` ve `docker run --env-file` denemek.
8. Publishable anahtarla RLS reddini denemek ([02](02-supabase.md)).
9. Tüm "Taslak — yapay zekâ" belgelerini kendi cümleleriyle yeniden yazmak (NEXA gereği).
10. 5 görüşme, 3 planı İstanbul'u bilen birine okutmak, Kaan'la kırma testi (nexa-compliance).
11. Karar: W5 modeli kullanılacak mı (T7).

## 25. Sonraki geliştirme aşaması

Sırayla:
1. `venues` işini bitir; `npx vitest run` temiz olsun; commit.
2. Push (onayla), CI'nın ilk koşusunu gör.
3. Deploy (staging), sonra `/api/health`, çevrimdışı ve ödeme akışını canlı adreste dene.
4. Ölç: Lighthouse, gecikme, paket aktarım boyutu; fotoğrafları küçült.
5. Hata izleme, CSP, dağıtık istek sınırı.
6. Gerçek kullanıcılarla 10 kişilik deneme (NEXA T9).
7. Ancak ondan sonra canlı iyzico ve production kararı.
