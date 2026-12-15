> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 02 — Supabase

## Ne var

- Tek migration: `supabase/migrations/20261215000000_init.sql`.
- Sunucu `@supabase/supabase-js` ile **secret key** kullanır (`src/lib/store-supabase.ts`). Anahtar yalnız sunucuda. Tarayıcıda Supabase istemcisi yok.
- Store seçimi (`src/lib/store.ts`): `NEXT_PUBLIC_SUPABASE_URL` ve `SUPABASE_SECRET_KEY` varsa Supabase; yoksa yerelde `.data/db.json`. Production'da Supabase yoksa uygulama dosya deposuna düşmez, hata verir (`ALLOW_FILE_STORE=1` ile açıkça izin verilmedikçe).
- Supabase hatası olursa depo hata fırlatır (`must()`); başka veriye düşmez.
- Yerel geliştirme de gerçek (hosted) Supabase'e bağlanabiliyor (ana mühendis).
- `npm run test:db` gerçek Supabase'e karşı: **5 geçti** (ana mühendis). Kapsam: gezi kaydet/oku ve kota, siparişi eşzamanlı çağrıda tam bir kez açma, ödeme sonrası plan güncellemesinin kilidi bozmaması (koşullu yazma), olay ve geri bildirim, sahip silme. Bu belge bu testi yeniden çalıştırmadı.
- `GET /api/health` yerel prod build'de: `{"ok":true,"store":"supabase","db":true,"payments":true}` (ana mühendis).

## Gerçek tablolar

| Tablo | Amaç | Not |
|---|---|---|
| `trips` | Gezi: `answers`, `plan`, `plan_en` (jsonb), `package_id`, `consent`, `owner_hash` | İndeks: `(owner_hash, created_at desc)`, `created_at`. `updated_at` tetikleyiciyle |
| `payment_orders` | Sipariş: tutar, durum (`pending/review/paid/failed`), `token` (unique), `payment_id` | `trip_id` `text`, FK yok (bilerek) |
| `payment_events` | Ödeme olayı idempotency anahtarı (`event_key` PK) | `order_id` → `payment_orders` FK |
| `analytics_events` | Kendi ölçüm olaylarımız | `name` ≤ 64, `sid` ≤ 80 karakter kısıtı |
| `feedback` | Anonim mesaj (2–2000 karakter) | |

İki fonksiyon (`security definer`, `search_path = public`):

- `grant_order(order, payment_id, event_key)`: siparişi satır kilidiyle `paid` yapar, gezinin paketini açar, "tam-takvim"i asla düşürmez. `new / already / none` döner.
- `delete_owner(owner, sid)`: geziyi siler, siparişi anonimleştirir (`silindi`, token ve ödeme linki silinir), o tarayıcının olaylarını siler.

## RLS modeli

- Beş tablonun hepsinde `enable row level security` var. **Hiç policy yok.** Yani `anon` ve `authenticated` rolleri hiçbir satıra erişemez.
- Erişim yalnız sunucudan, secret key (service role) ile olur. Sahiplik denetimi uygulama kodunda (`getOwnerHash` + `safeEqual`).
- İki fonksiyonda `revoke all … from public, anon, authenticated` ve `grant execute … to service_role` var. Yani publishable anahtarla çağrılamazlar.
- Bu tasarım Supabase Auth'a dayanmaz çünkü kullanıcı hesabı yok (bkz. [03](03-security-and-privacy.md)).
- **Doğrulanmadı:** publishable (anon) anahtarla gerçek bir REST isteğinin reddedildiği ayrıca denenmedi. Kanıt migration'ın okunmasıdır. Önerilen kontrol: publishable anahtarla `GET {SUPABASE_URL}/rest/v1/trips?select=id` → boş liste veya yetki hatası beklenir; satır dönerse RLS bozuktur.
- Risk: secret key sızarsa RLS devre dışı gibi davranır. Anahtar yalnız sunucu ortam değişkeninde olmalı, `NEXT_PUBLIC_` ile başlamamalı.

## GPT'nin sorduğu tablolar: var mı, neden yok

| Tablo | Durum | Gerekçe |
|---|---|---|
| `profiles` | Yok | Hesap yok (ürün ilkesi). Sahiplik `trips.owner_hash` |
| `user_preferences` | Yok | Tercihler gezinin cevaplarıdır; `trips.answers` içinde |
| `onboarding_answers` | Yok | Taslak tarayıcıda (localStorage), gönderilince `trips.answers` |
| `trips` | **Var** | |
| `trip_days` | Yok | Günler `trips.plan` jsonb içinde. Plan bütün olarak okunur ve yazılır; günlere göre sorgu ihtiyacı yok |
| `trip_stops` | Yok | Aynı. Durak değiştirme planı baştan kurar |
| `saved_places` | Yok | Kaydedilenler tarayıcıda (`SavedClient`, localStorage). Sunucuya gitmez |
| `favorites` | Yok | `saved_places` ile aynı gerekçe |
| `places` | Yok | `src/data/places.json`: kaynak linki ve kontrol tarihiyle elle derlenen katalog, testle korunuyor (`data.test.ts`) |
| `place_categories` | Yok | Kategori/ilgi alanı katalog dosyasında |
| `place_sources` | Yok | Kaynak ve tarih her kaydın içinde |
| `accommodations` | Yok | Oteller `src/data/venues.json` dosyasında (15.840 satır, ~4 MB). Fiyat tutulmuyor |
| `transportation_options` | Yok | `src/data/transport.json`, `fares.json` |
| `route_requests` / `route_results` / `route_history` | Yok | Rota sağlayıcısı yok. Mesafe kuş uçuşu × 1,3 (tahmin), her seferinde hesaplanır |
| `ai_generation_jobs` | Yok | Yapay zekâ üretimi yok (motor deterministik) |
| `provider_usage` | Yok | Ücretli dış API yok (iyzico dışında) |
| `feedback` | **Var** | |
| `trip_collaborators` | Yok | Paylaşım/ortak düzenleme özelliği yok; tek sahip çerezi |
| `audit_events` | Kısmen | Ayrı tablo yok. `payment_events` ödeme idempotency'si içindir, denetim kaydı değil. Webhook alındı olayı `analytics_events` içine `webhook_received` adıyla yazılır |

GPT listesinde olmayan ama var olanlar: `payment_orders`, `payment_events`, `analytics_events`.

Tabloların eklenme tetikleyicileri: hesap eklenirse `profiles`; kataloğu deploy etmeden düzenleme ihtiyacı doğarsa `places` ve ilişkili tablolar; günlere/duraklara göre sorgu (örn. en çok eklenen yer) gerekirse `trip_stops`; gerçek rota sağlayıcısı eklenirse `route_*`; model eklenirse `ai_generation_jobs` ve `provider_usage`.

## PostGIS

Migration'da `create extension postgis` yok ve tablolarda `geography/geometry` sütunu yok. Koordinatlar JSON dosyalarında ve plan jsonb'sinde. Yakınlık sorgusu veritabanında yapılmıyor. Hosted projede uzantının başka yoldan açık olup olmadığı: Bilinmiyor. Gerekli olduğu an: "bana şu kadar yakın mekânlar" gibi sorguların veritabanında, mekânlar tabloya taşındıktan sonra yapılması.

## Kalan adımlar

1. Publishable anahtarla RLS reddini gerçekten dene (yukarıdaki komut).
2. Staging ve production için ayrı Supabase projeleri aç. Aynı migration'ı ikisine uygula. Migration'ın hosted projeye nasıl uygulandığı (CLI mı, SQL editörü mü) belgelenmedi: Bilinmiyor.
3. Yedek planı: Supabase Free planında otomatik yedek belgelenmemiş (bkz. [06](06-reliability-and-recovery.md)). Düzenli `supabase db dump` al.
4. Free proje 1 hafta etkinlik olmazsa duraklatılır (supabase.com/pricing, 16.12.2026). Demo öncesi projeyi uyandır ya da Pro'ya geç.
5. Saklama süresi: gezi 90 gün sonra silinir (`saveTrip` her kayıtta eski satırları siler; `getTrip` süresi dolanı görmez). `analytics_events` ve `feedback` için süre sınırı yok. Karar gerekir.
6. `/stats` en yeni 20.000 olayı okur (`events()` sayfalama). Olay sayısı bunu aşarsa eski olaylar istatistiğe girmez.
7. Dosya deposundan taşıma betiği var: `scripts/import-db-json.mjs` (`npm run db:import`). Bu belgede çalıştırılmadı.
