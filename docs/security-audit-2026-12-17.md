# RotaGo güvenlik denetimi (17.12.2026)

**Kapsam:** Kod okuma ve yerel birim testleri. Canlı siteye tarama, yük ya da saldırı gönderilmedi. `.env` dosyası açılmadı.
**Sonuç:** Kritik ya da yüksek seviyede açık bulunmadı. Ödeme, sahiplik (IDOR), Google girişi ve veritabanı izinleri sağlam. Orta ve düşük seviyedeki bulgular düzeltildi; kalan riskler aşağıda.

## Bulgular

| # | Seviye | Yer | Sorun ve nasıl görülür | Durum |
|---|---|---|---|---|
| 1 | Orta | `src/components/GoogleLogin.tsx:20` | **Ortak cihazda çıkış.** Çıkış isteği başarısız olunca (çevrimdışı, sunucu hatası) arayüz yine "çıkış yapıldı" gibi davranıyordu, ama hesap çerezi tarayıcıda kalıyordu. Çıkıştan sonra service worker önbelleğinde (`rotago-v3`) `/api/trips/{id}` kopyaları da kalıyordu; bu kopyalarda planı taşıyan `recoverKey` de var. Sonraki kişi çevrimdışıyken planı açabilir ve kurtarma linkiyle planı kendine taşıyabilirdi. | Düzeltildi: `bda5bce` |
| 2 | Orta | `src/app/stats/page.tsx:12` | **/stats anahtar denemesi.** Yönetici girişinde deneme sınırı yoktu, anahtar art arda denenebiliyordu. Artık IP başına 15 dakikada 10 deneme var. | Düzeltildi: `6a98bc9`. Ek olarak `ADMIN_KEY` en az 24 rastgele karakter olmalı (aşağıda "Sahibin yapacakları"). |
| 3 | Düşük | `api/auth/google`, `logout`, `me`, `checkout` | **Kayıttaki IP sahte olabiliyordu.** Bu yerler IP'yi `x-forwarded-for` başlığının ilk değerinden alıyordu; bu değeri istemci kendisi yazabilir. Böylece `auth_log.ip_hash` ve iyzico'ya giden alıcı IP'si istenen değere ayarlanabiliyordu. Artık hız sınırıyla aynı kaynak kullanılıyor (`clientKey`: Vercel'in yazdığı `x-real-ip`). | Düzeltildi: `e2761d2`, `0ff9e67`; testli |
| 4 | Düşük | `api/auth/google:16`, `logout:7` | **Bozuk Origin'de 500.** `Origin: null` ya da bozuk bir Origin gelince `new URL` hata veriyordu ve istek 403 yerine 500 ile bitiyordu. Saldırıda kullanılamıyordu, ama kayıtları gereksiz hatayla dolduruyordu. Artık `sameOrigin()` 403 döndürüyor. | Düzeltildi: `e2761d2`; testli |
| 5 | Düşük | `api/payment/webhook` | **İmzasız istek kayıt tablosunu doldurabiliyordu.** Her istek, imzasız olsa bile, `analytics_events` tablosuna bir satır yazıyordu ve sınır yoktu. Artık IP başına dakikada 120 istek var. | Düzeltildi: `0ff9e67` |
| 6 | Düşük | `checkout`, `payment/callback`, `webhook` | **Hata kaydında gizli bilgi riski.** `console.error(e)` hatanın tamamını yazıyordu; SDK hataları istek ayarlarını, yani yetki başlığını, taşıyabilir. Artık yalnız hatanın adı ve en fazla 200 karakterlik mesajı yazılıyor (`src/lib/log.ts`). | Düzeltildi: `0ff9e67` |
| 7 | Düşük | `next.config.ts` | **HSTS ve CSP yoktu.** İki başlık eklendi: HSTS (2 yıl) ve uygulamayı bozmayan bir CSP (`frame-ancestors 'none'; object-src 'none'; base-uri 'self'`). Tam bir `script-src` politikası Next'in satır içi betikleri için nonce gerektirir; demodan önce eklemek riskli, sonraya bırakıldı. | Kısmen düzeltildi: `9f01cfb` |
| 8 | Düşük | `src/lib/student.ts:8` | **Boş anahtarla imza.** `APP_SECRET` yoksa öğrenci kodları ve kanıtları boş anahtarla imzalanıyordu; bu durumda herkes kanıt üretebilirdi. Canlıda `APP_SECRET` olduğu için sorun yaşanmadı, ama artık anahtar yoksa hata veriliyor. | Düzeltildi: `23cf35d`; testli |

## Kontrol edilen ve sağlam bulunanlar

- **Ödeme:** Fiyat sunucuda hesaplanıyor (`chargeFor`); istemcinin gönderdiği `expectedTRY` yalnız karşılaştırma için kullanılıyor. Callback ve webhook gövdesine güvenilmiyor: `settle()` sonucu iyzico'dan `retrievePayment` ile soruyor, imzayı, tutarı, para birimini ve sipariş/token eşleşmesini kontrol ediyor. Webhook ayrıca `X-IYZ-SIGNATURE-V3` imzasını sabit zamanlı karşılaştırmayla doğruluyor. Aynı ödeme iki kez işlenemiyor: `grant_order` idempotent ve `payment:<id>` anahtarıyla tekil. Ödeme sırasında başka bir sekmede ikinci ödeme yapılırsa bu ödeme iade incelemesine düşüyor. `grant_order`, `delete_owner` ve `insert_trip_capped` fonksiyonlarında `anon` ve `authenticated` için yetki kaldırılmış; tüm tablolarda RLS açık. Tarayıcıya giden publishable key bu fonksiyonları çağıramıyor.
- **Sahiplik (IDOR):** `/api/trips/[id]` ve altındaki tüm uçlar (calendar, edit, replace, refund) sahip çerezinin HMAC değerini sabit zamanlı karşılaştırıyor. Plan yoksa da başkasınınsa da aynı 404 dönüyor; bu yüzden plan kimlikleri yoklanamıyor. Paylaşım linki yalnız okuma izni veriyor ve kurtarma ya da ödeme bilgisi döndürmüyor. `/recover` için hem tam paket hem de plana ve mevcut sahibine bağlı HMAC anahtarı gerekiyor; anahtar bir kez kullanılınca geçersiz oluyor. `/api/me DELETE` başka sitelerden tetiklenemiyor: DELETE isteği CORS ön kontrolü gerektiriyor ve çerez `SameSite=Lax`.
- **Google girişi:** Login CSRF koruması doğru: Origin aynı host olmalı, istek JSON olmalı ve `sec-fetch-site` "cross-site" olmamalı (test var). `rg_after_login` yalnız `/onboarding(?s=N)` adresine izin veriyor, açık yönlendirme yok. Misafir planları hesaba yalnız aynı tarayıcının çereziyle ve doğrulanmış Google kullanıcısıyla taşınıyor; access token sunucuda Supabase'e soruluyor ve e-posta doğrulanmış bir Google sağlayıcısı şartı var.
- **Kayıtlar:** `auth_log` tablosunda RLS açık ve yetkiler kaldırılmış. IP yalnız HMAC olarak saklanıyor; user agent en fazla 160 karakter. 2 yıllık saklama süresi uygulamada her yeni kayıtta eski satırlar silinerek uygulanıyor (`store-supabase.ts:164`). `/api/events` olay adlarını izin listesiyle sınırlıyor ve konum, plan ya da e-posta gibi alanları atıyor. Hata bildiriminde kimlikler maskeleniyor; `?k=` ve `#key` gönderilmiyor (yalnız `pathname`).
- **SSRF:** Dışarıya yapılan istekler sabit adreslere gidiyor (Overpass, fx, Resend). Overpass sorgusu kategori izin listesinden kuruluyor, konum sayıya çevriliyor.
- **XSS:** `dangerouslySetInnerHTML` kullanılmıyor.

## Kalan riskler (bilerek bırakıldı)

- **Hız sınırları sunucu örneği başına bellekte tutuluyor.** Vercel'de her örnek ayrı sayıyor, bu yüzden dağıtık bir saldırıda sınırlar zayıf kalır. Trafik artınca Upstash ya da Supabase tabanlı ortak bir sayaca geçilmeli (kodda `shortcut:` notu var).
- **Hesap çerezi geri alınamıyor.** Hesap çerezi kullanıcı kimliğinin HMAC'inden türetiliyor ve hiç değişmiyor. Çalınan bir çerez ancak `APP_SECRET` değiştirilerek geçersiz kılınabilir; bu da herkesi çıkışa zorlar. İleride oturum tablosu ve "tüm cihazlardan çık" özelliği eklenebilir.
- **Paylaşım linki süresiz.** Grup paylaşım linki plan silinene kadar geçerli kalıyor ve tek tek iptal edilemiyor.
- **Zod yalnız `edit` ucunda kullanılıyor.** Diğer uçlarda girdiler elle kontrol ediliyor: tür, uzunluk, UUID biçimi ve izin listesi. Bu turda bu kontrollerle doğrulanmayan bir alana rastlanmadı. Tüm uçları zod'a taşımak demodan önce gerekli değil.
- **`analytics_events` için saklama süresi tanımlı değil.** Gizlilik sayfası da bir süre vaat etmiyor. Sahip bir süre belirlemeli (ör. 12 ay); buna göre bir migration yazılabilir.
- **Tam CSP (`script-src`) yok.** Nonce'lu bir proxy kurulması gerekiyor, demodan sonraya bırakıldı.

## Sahibin yapacakları

1. Vercel'de `ADMIN_KEY` değerinin en az 24 rastgele karakter olduğunu kontrol et. Kod `.env` dosyasını okumadığı için bu doğrulanamadı.
2. Deploy'dan sonra canlı sitede başlıkları kontrol et (`curl -sI https://<site>/` çıktısında `content-security-policy` ve `strict-transport-security` görünmeli). Ödeme sayfasının açıldığını ve Google girişinin çalıştığını bir kez dene.

## Commit'ler

`e2761d2`, `0ff9e67`, `6a98bc9`, `9f01cfb`, `bda5bce`, `23cf35d` (yalnız yerel commit'ler; push yapılmadı).
