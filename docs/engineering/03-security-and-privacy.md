> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 03 — Güvenlik ve gizlilik

Kapsam: kod okuması (16.12.2026) + README'deki kendi kırma testimiz + ana mühendisin bugünkü doğrulamaları. Bağımsız bir sızma testi yapılmadı. Bu belge yeni bir güvenlik testi koşturmadı.

## Kimlik doğrulama kararı: ertelendi (gerekçeli)

Durum: **DEFERRED WITH JUSTIFICATION.** GPT hesap (e-posta/Google) istedi. Yapılmadı.

Gerekçe:
- Ürünün farkı "hesapsız plan". Rakip araştırmamızda hesap duvarı en çok şikâyet edilen konuydu (README "E-posta / hesap adımı yok"; `docs/research/user-review-analysis.md`: 44 "erken ödeme/hesap duvarı" şikâyeti).
- Hesap eklemek SMTP veya OAuth yapılandırması ister (Bilinmiyor: bunun için gereken süre/maliyet ölçülmedi).
- Bugünkü sahiplik (anonim çerez) amaca yetiyor. Bedeli: çerez silinirse veya başka cihaza geçilirse plana erişim kaybolur. Veri 90 gün sonra zaten silinir.

Ne var: kimlik yerine **sahiplik**. `rg_owner` çerezi 32 bayt rastgele, `httpOnly`, `SameSite=Lax`, production'da `Secure`, 90 gün. Sunucu DB'ye yalnız `HMAC-SHA256(token, APP_SECRET)` yazar (`src/lib/session.ts`). Karşılaştırma sabit zamanlı (`safeEqual`). Başkasının veya olmayan gezi aynı 404'ü verir.

Yetkilendirme (authorization): her gezi, takvim, durak değiştirme ve ödeme rotası sahiplik kontrolü yapar (`trips/[id]/route.ts`, `replace`, `calendar`, `checkout`). Paket kilidi `tripView` ile sunucuda uygulanır; tarayıcıda gizleme yok.

Veri silme var: `DELETE /api/me` ("Verimi sil").

Ne zaman yeniden değerlendirilir: cihazlar arası erişim, paylaşım/ortak düzenleme veya "planımı kaybettim" destek talepleri gerçek kullanıcıdan gelirse.

## Uygulanmış önlemler

Commit mesajlarından ve koddan:

| Önlem | Kanıt |
|---|---|
| Fiyat yalnız sunucuda; istemci yalnız paket kimliği yollar | `packages.ts`; README kırma testi: `price: 1` yok sayıldı |
| Fiyat doluluk günlerinden hesaplanır (≤5 gün 100 TL, 6–10 gün 140 TL, 11–14 gün 180 TL, takvim +20) | `packages.ts`, `packages.test.ts` |
| Ödeme anında fiyat yeniden kontrol edilir; uyuşmazsa `review` | `settle.ts`, `settle.test.ts` (commit af1e011) |
| Eski fiyatlı ödeme linki tekrar kullanılmaz | `checkout/route.ts` (commit 7b2b964) |
| Callback gövdesine güvenilmez; token ile iyzico'dan retrieve; tutar ve para birimi kontrolü | `settle.ts` |
| Webhook V3 imzası doğrulanır; imza yoksa/yanlışsa 401; gövde ≤ 16 KB; doğrulanmamış gövdeden yalnız sabit boolean loglanır | `webhook/route.ts`, `iyzico.test.ts` |
| Ödeme onayı tek transaction'da, idempotent | `grant_order()` (migration); `test:db` eşzamanlılık testi |
| Durak değiştirme ödemeyi ezmez: koşullu güncelleme (`expectedPackage`), çakışmada 409 | `updatePlan`; commit 91510ee; `test:db` |
| Ödenmiş plan, ödenen gün sayısının üstüne çıkamaz | `replace/route.ts` (commit af1e011) |
| Yalnız yemekli gün satılmaz, boş planda paywall yok | `view.ts`, `view.test.ts` (commit b1229c3) |
| Olay izin listesi; `lat/lng/coord/email/name/place/trip/answer` adlı alanlar atılır | `events/route.ts` |
| Ödeme yalnız HTTPS adreste (production) | `checkout/route.ts` |
| Alıcı bilgisi sabit sandbox yer tutucu; kimlik/adres istenmez | README "iyzico resmî örneğiyle farklar" |
| Güvenlik başlıkları: `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` | `next.config.ts` |
| RLS her tabloda açık, policy yok; fonksiyonlar yalnız `service_role` | migration |
| `/stats` yönetici anahtarı: `HMAC` çerezi, `httpOnly`, `SameSite=Strict`, yol `/stats`, 8 saat | `stats/page.tsx` |
| İstek sınırı: feedback 5/10 dk, events 120/dk, replace 30/10 dk, checkout 10/10 dk; gezi oluşturma 3/gün/çerez (DB) | `ratelimit.ts`, rotalar. feedback 6. istek 429 + `Retry-After: 600` (ana mühendis) |
| Sınırlayıcı anahtarı `x-real-ip` (Vercel yazar), yoksa `x-forwarded-for`'un son atlaması; bellek sınırı dolunca en eski 1.000 anahtar silinir (hepsi sıfırlanmaz) | `ratelimit.ts`; `ratelimit.test.ts` (commit `a018329`) |
| Service worker yalnız belirli sayfaları saklar; `/stats`, `/payment`, diğer API'ler hariç; 401/403/404'te kopya silinir; "Verimi sil" önbelleği temizler | `public/sw.js` (commit `ed4fae0`) |
| Kendi kırma testi: 11 deneme, hepsi engellendi | README "Kırma testi (T11)" |
| KVKK: açık rıza kutusu (boş gelir), rıza sürümü kayda yazılır, aydınlatma sayfası | `trips/route.ts`, `/privacy` |
| Docker: root olmayan kullanıcı (`node`), `.dockerignore` `.env*` dışlar | `Dockerfile`, `.dockerignore` (build doğrulanmadı) |

Not: önceki turlarda Codex ve agy (Antigravity) bulguları commit mesajlarında geçiyor (b1229c3 "Codex bulguları", f205ce4 "agy önerisi"). Arka planda bir güvenlik gözden geçirme eklentisi (security-review) de çalıştırıldı; çıktısı bu belgede ayrıca değerlendirilmedi.

## Kalan riskler

| # | Risk | Etki | Durum |
|---|---|---|---|
| 1 | **CSP yok** | XSS'e karşı ek katman eksik | MISSING. Leaflet ve harita karoları için dikkatli politika gerekir |
| 2 | **İstek sınırı bellek içi, instance başına** | Serverless'ta her instance ayrı sayar; toplam sınır gevşer | Tetikleyici: gerçek trafikle deploy. Upstash/Supabase tabanlı sınırlayıcı |
| 3 | Sınırlayıcı Vercel dışında (örn. Docker) `x-real-ip`/`x-forwarded-for`'a güvenir; istemci bu başlığı kendisi koyabilir | Sınır atlatılabilir | Güvenilir bir proxy arkasında koşulmalı. Bu davranış denenmedi |
| 4 | Başlık hiç yoksa herkes `"local"` kovasını paylaşır | Yerelde herkes aynı sayaçta | Yerel için kabul |
| 5 | Gezi kotası (3/gün) çerezle sayılır; çerez silinince sıfırlanır | Ücretsiz önizleme sınırı aşılabilir | Kodda `shortcut` yorumu var; hesapsız modelin bedeli |
| 6 | Durak değiştirme 1. günü yeniden kurar; ödemeyen kişi kilitli günlerdeki bir yerin adını görebilir | Küçük bilgi sızıntısı; en fazla 10 değişiklik | README'de **kabul edilmiş** risk (yerler zaten Keşfet'te açık) |
| 7 | `/stats` giriş formunda deneme sınırı yok | Yönetici anahtarı kaba kuvvetle denenebilir | Kod okumasından çıkarım; denenmedi. Uzun, rastgele `ADMIN_KEY` kullan |
| 8 | `/api/events` kimlik doğrulamasız ve `sid` serbest (≤64 karakter) | Ölçüm verisi kirletilebilir | Sınır 120/dk/IP ile kısmen azaltılır |
| 9 | `analytics_events` ve `feedback` için saklama süresi yok | KVKK açısından veri minimizasyonu | Karar gerekir |
| 10 | Webhook yalnız iyzico hesabında imza özelliği açılırsa gelir | Callback yolu yine çalışır | BLOCKED BY EXTERNAL CONFIGURATION |
| 11 | Supabase secret key sızarsa RLS işe yaramaz | Tüm veri | Anahtar yalnız sunucu env'inde; sızıntıda döndür (rotate) |
| 12 | `npm audit` sonucu bilinmiyor | Bağımlılık açığı | CI'da var ama hiç koşmadı. Ölçülmedi |
| 13 | Siparişler silmede muhasebe için saklanır (anonimleşir) | Hukuki saklama dayanağı | Bilinmiyor: hukukçu görüşü alınmadı |
| 14 | KVKK metni bir hukukçu tarafından incelenmedi | Uyum | Doğrulanmadı |
| 15 | Çerez sahipliği: çerez gidince plan erişilemez; localStorage'daki `rg_trips` listesi kalır ama gezi 404 döner | Kullanıcı kaybı hissi | Kabul edilmiş tasarım bedeli |
| 16 | CSRF belirteci yok; `SameSite=Lax` ile çapraz site POST'ta çerez gitmez | Düşük | Kod okumasından çıkarım; denenmedi |
| 18 | Yeni `GET /api/places` kimlik doğrulamasız ve halka açık Overpass sunucularına sorgu atar. Kodda: il adı 81 il listesinden doğrulanır, ilçe adı tırnak/ters bölü temizlenip 60 karaktere kısılır, koordinat Türkiye kutusu içinde olmalı, 30/dk sınır, 24 saat önbellek | Dış servise yük/kötüye kullanım | Kod okundu, **denenmedi** ve henüz commit edilmedi |
| 17 | Hata kaydı/izleme yok | Üretimde sorun geç fark edilir | MISSING. Bkz. [06](06-reliability-and-recovery.md) |

## Gerekli yapılandırma (güvenlik için)

- `APP_SECRET`: en az 32 karakter rastgele. Yoksa/kısaysa sahiplik çalışmaz (kod hata verir). Değişirse tüm mevcut sahiplikler geçersiz olur.
- `ADMIN_KEY`: uzun ve rastgele.
- `SUPABASE_SECRET_KEY`: yalnız sunucu. `NEXT_PUBLIC_` ile başlatma.
- `APP_URL`: production'da `https://` ile başlamalı (yoksa ödeme açılmaz).
- iyzico canlı anahtarlar ve webhook imzası: yalnız canlı üye iş yeri onayından sonra.
- Ayrıntılı liste: [04](04-environments.md).

## Gizlilik özeti (koddan)

- Sunucuda tutulan: gezi (cevaplar + plan), rıza kaydı, sipariş, ad/e-posta içermeyen anonim olaylar, anonim mesajlar.
- Tutulmayan: ad, e-posta, telefon, TC kimlik, kart bilgisi (kartı iyzico formu alır).
- Harita karoları OpenStreetMap'ten gelir; tarayıcının IP'si onlara gider (`/privacy` metni bunu söylüyor).
- "Verimi sil": geziler ve o tarayıcının olayları silinir, siparişler anonimleşir, çerez ve tarayıcı verisi temizlenir, çevrimdışı önbellek temizlenir.
