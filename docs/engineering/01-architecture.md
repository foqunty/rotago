> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 01 — Mimari

RotaGo tek bir Next.js 16 uygulamasıdır (modüler monolit). Ayrı servis, kuyruk veya mikroservis yok. Sayfalar ve API aynı süreçte çalışır. Veri Supabase Postgres'tedir (yoksa yerelde dosya deposu).

Kural: bu belgedeki her şema koddan çıkarıldı (`src/lib/*.ts`, `src/app/api/**`, `supabase/migrations/20261215000000_init.sql`). Kodda olmayan bir kutu çizilmedi. "Planlanan" diye işaretli olanlar henüz yok. Mermaid şemaları bir Mermaid işleyicisinde render edilerek denenmedi.

## Modüller

| Modül | Dosya | İş |
|---|---|---|
| Plan motoru | `src/lib/engine.ts` | Deterministik plan. Veriden saat/ücret okur |
| Veri | `src/data/*.json`, `src/lib/data.ts` | Yerler, ücretler, ulaşım, mekânlar, fotoğraf kaynakları |
| Görünüm / kilit | `src/lib/view.ts` | Sunucudan çıkan tek biçim. Ödeme yoksa yalnız 1. gün |
| Paket / fiyat | `src/lib/packages.ts` | Fiyat yalnız sunucuda |
| Sahiplik | `src/lib/session.ts` | httpOnly çerez + HMAC |
| Depo | `src/lib/store.ts`, `store-supabase.ts` | Supabase veya dosya |
| Ödeme | `src/lib/iyzico.ts`, `settle.ts` | iyzico Checkout Form, doğrulama, idempotent onay |
| İstek sınırı | `src/lib/ratelimit.ts` | Bellek içi kayan pencere |
| Çevrimdışı | `public/sw.js`, `src/components/Offline.tsx` | Service worker (yalnız production) |

## 1. Sistem şeması

```mermaid
flowchart LR
  B["Tarayici (React 19, Leaflet)"] -->|HTTPS| N["Next.js 16 (sayfalar + /api)"]
  B -->|harita karolari| OSM["OpenStreetMap tile sunucusu"]
  B -.->|SW onbellek| SW["Service Worker (rotago-v2)"]
  N -->|secret key, sunucu| SB[("Supabase Postgres")]
  N -->|Checkout Form, retrieve| IY["iyzico (sandbox)"]
  IY -->|callback + webhook| N
  N -->|okur| D["src/data/*.json"]
  B -.->|anonim mesaj, opsiyonel| W3["Web3Forms"]
```

Notlar:
- Tarayıcı Supabase'e doğrudan bağlanmaz. Tablolar RLS açık, policy yok.
- "Bize yaz" mesajları sunucudan Resend ile `FEEDBACK_TO` adresine iletilir (`src/lib/mail.ts`); adres sitede görünmez.
- Yol tarifi uygulama içinde hesaplanmaz; Google/Apple Haritalar bağlantısı açılır.

## 2. İstek yaşam döngüsü (örnek: plan oluşturma)

```mermaid
sequenceDiagram
  participant T as Tarayici
  participant R as POST /api/trips
  participant S as session.ts
  participant E as engine.ts
  participant DB as store (Supabase)
  T->>R: answers + consent
  R->>R: consent true mu, zod AnswersSchema
  R->>S: getOrCreateOwnerHash()
  S-->>R: HMAC(cerez), cerez yoksa olusturulur
  R->>DB: recentTrips(owner) >= 3 ise 429
  R->>E: generatePlan(places, answers, fares) TR + EN
  R->>DB: saveTrip
  R-->>T: 201 tripView (yalniz 1. gun)
```

## 3. Veritabanı ilişkileri (gerçek migration)

Yalnız `payment_events.order_id → payment_orders.id` gerçek yabancı anahtardır. `payment_orders.trip_id` bilerek `text`'tir ve FK değildir: gezi silinse bile sipariş muhasebe için kalır ('silindi' ile anonimleşir). Kesikli çizgi mantıksal bağdır.

```mermaid
erDiagram
  trips {
    uuid id PK
    text owner_hash
    jsonb answers
    jsonb plan
    jsonb plan_en
    text package_id "tam, tam-takvim veya null"
    jsonb consent
    timestamptz created_at
    timestamptz updated_at
  }
  payment_orders {
    uuid id PK
    text trip_id "FK degil"
    text owner_hash
    text package_id
    numeric amount_try
    text status "pending, review, paid, failed"
    text token UK
    text payment_page_url
    text payment_id
    timestamptz paid_at
  }
  payment_events {
    text event_key PK
    uuid order_id FK
    timestamptz processed_at
  }
  analytics_events {
    bigint id PK
    text name
    text sid
    jsonb props
    timestamptz at
  }
  feedback {
    bigint id PK
    text message
    timestamptz at
  }
  payment_orders ||--o{ payment_events : "order_id FK"
  trips ||..o{ payment_orders : "trip_id mantiksal, FK yok"
```

`analytics_events.sid` tarayıcı kimliğidir; `trips` ile bağı yok. Veri silmede `delete_owner()` o `sid`'in olaylarını da siler.

## 4. Sahiplik akışı (çerez, hesap değil)

```mermaid
flowchart TD
  A["Ilk istek: rg_owner cerezi yok"] --> B["32 bayt rastgele token uret"]
  B --> C["httpOnly, SameSite=Lax, 90 gun, prodda Secure"]
  C --> D["DB'ye yalniz HMAC-SHA256(token, APP_SECRET) yazilir"]
  D --> E["Sonraki istek: cerez, HMAC, trip.owner_hash ile safeEqual"]
  E -->|eslesir| F["tripView doner"]
  E -->|eslesmez veya yok| G["404, yok ile baskasinin ayni cevap"]
  H["Verimi sil: DELETE /api/me"] --> I["delete_owner: gezi + olaylar silinir, siparis anonimlesir, cerez silinir"]
```

Supabase Auth, e-posta veya Google girişi yok. Gerekçe: [03](03-security-and-privacy.md).

## 5. Plan üretimi

```mermaid
flowchart LR
  A["Wizard: 10 ekran, cevaplar localStorage'da"] --> B["POST /api/trips"]
  B --> C["places.json + fares.json"]
  C --> D["engine.generatePlan: kapali gun, saat, ucret, bolge, butce"]
  D --> E["Mesafe = kus ucusu x 1,3 (tahmin)"]
  D --> F["plan TR + plan EN"]
  F --> G["trips.plan / plan_en (jsonb)"]
  G --> H["tripView: 1. gun acik, kalani kilitli"]
```

Durak değiştirme: `POST /api/trips/:id/replace` seçilen yeri `answers.skip`'e ekler ve planı baştan kurar. Geri alma `skip`'in son elemanını çıkarır. En fazla 10 değişiklik.

## 6. Ödeme akışı

```mermaid
sequenceDiagram
  participant T as Tarayici
  participant C as POST /api/checkout
  participant IY as iyzico
  participant CB as /api/payment/callback
  participant WH as /api/payment/webhook
  participant ST as settle()
  participant DB as Supabase
  T->>C: tripId + packageId
  C->>C: sahiplik, fiyat = chargeFor(planlanan gun)
  C->>DB: saveOrder(pending)
  C->>IY: initCheckout
  IY-->>C: paymentPageUrl + token
  C-->>T: url
  T->>IY: kart bilgisi (RotaGo gormez)
  IY->>CB: POST token (tarayici yonlenir)
  CB->>ST: settle(token)
  IY->>WH: POST X-IYZ-SIGNATURE-V3 (hesap ayari gerekir)
  WH->>ST: imza gecerliyse settle(body.token)
  ST->>IY: retrieve(token), govdeye guvenilmez
  ST->>ST: tutar, para birimi, plan fiyati tekrar kontrol
  ST->>DB: grant_order() tek transaction, idempotent
  ST-->>T: success, failed veya cancelled sayfasi
```

Fiyat tutmazsa sipariş `review` durumuna alınır ve yeni ödeme alınmaz. Callback ve webhook aynı anda gelse bile `grant_order` satır kilidi ve `event_key` ile ikinci çağrıya `already` döner.

## 7. Dağıtım hattı (PLANLANAN, henüz çalışmadı)

```mermaid
flowchart LR
  P["git push / PR"] --> CI["GitHub Actions: npm ci, next typegen + tsc, lint, vitest, build, npm audit"]
  CI -->|yesil| M["main"]
  M --> V["Vercel build + deploy (onay ve hesap gerekli)"]
  V --> H["/api/health ile kontrol"]
  V -.->|sorun| RB["Vercel: onceki deployment'a geri don"]
```

Durum: CI dosyası yazıldı, hiç koşmadı (push yok). Vercel deploy yapılmadı. Docker yolu da var (`Dockerfile`) ama `docker build` bu Mac'te doğrulanamadı (Docker daemon çalışmıyor).

## 8. Hata kurtarma

```mermaid
flowchart TD
  A["Kullanici sayfa acar"] --> B{"Ag var mi"}
  B -->|evet| C["Sayfa ve /api/trips/:id ag-oncelikli"]
  B -->|hayir| D{"SW onbelleginde var mi"}
  D -->|evet| E["Kayitli kopya + Internet yok bandi"]
  D -->|hayir| F["503 cevrimdisi sayfasi"]
  C -->|render hatasi| G["error.tsx: Tekrar dene / Planlarim"]
  C -->|DB hatasi| H["API hatasi: Supabase hatasi firlatilir, baska veriye dusulmez"]
  I["Uptime kontrolu"] --> J["GET /api/health: 200 ok veya 503 db=false"]
```

SW yalnız `/`, `/trips`, `/trips/:id`, `/explore`, `/saved`, `/places/:id` sayfalarını ve `GET /api/trips/:id` yanıtını saklar. `/stats`, `/payment/*` ve diğer API'ler saklanmaz. 401/403/404 gelirse kayıtlı kopya silinir. Durak değiştirme yanıtı gezinin çevrimdışı kopyası olarak saklanır. Harita karoları (OpenStreetMap) asla saklanmaz. Statik dosyalar ve `/photos/` önce önbellekten verilir.
