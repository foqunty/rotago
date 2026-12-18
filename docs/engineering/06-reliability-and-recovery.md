> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 06 — Güvenilirlik ve kurtarma

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


Bugün uygulama deploy edilmedi; bu yüzden çalışan bir üretim sistemi için ölçülmüş süre (RTO/RPO), kesinti oranı veya uptime yok: **Ölçülmedi**. Aşağıdaki "kod ne yapar" kısımları koddan okundu; "doğrulanmadı" diyenler denenmedi.

## Yedekleme

Kaynak: https://supabase.com/docs/guides/platform/backups ve https://supabase.com/pricing (ikisi de 16.12.2026'da okundu).

| Plan | Belgelenen yedek | Not |
|---|---|---|
| Free | Belgede otomatik yedek **listelenmiyor**. Sayfa, Free projelerin `supabase db dump` ile düzenli dışa aktarma yapmasını ve dış yedek tutmasını **öneriyor** | Free'de otomatik yedek olduğunu iddia etmiyoruz |
| Pro | Günlük yedek, 7 gün saklanır (fiyat sayfası: 25 USD/ay'dan) | |
| Team | Günlük yedek, 14 gün | |
| Enterprise | 30 güne kadar günlük yedek | |
| PITR (Pro ve üstü ek paket) | İstenen ana dönüş; en kötü durumda RPO 2 dakika (belge). 7 gün saklama ≈ 100 USD/ay (belge) | PITR açılınca günlük yedek alınmaz |

Notlar:
- Supabase yedekleri Storage nesnelerini içermez. RotaGo Storage kullanmıyor (kodda yok).
- Proje silinirse yedekler de silinir.
- Free projeler 1 hafta etkinlik olmazsa duraklatılır (fiyat sayfası). Demo öncesi kontrol et.

Yapılacaklar:
1. Canlıdan önce Pro'ya geç **ya da** en az günlük `supabase db dump` al ve Supabase dışında sakla.
2. Geri yükleme provası yap (yedeği yeni projeye yükle, `npm run test:db`'yi onun üzerinde koştur). Henüz yapılmadı: **Doğrulanmadı**.
3. Kodun kendisi git'tedir; kaynak veri (`src/data/*.json`) kodla birlikte versiyonlanır. Haftalık mekân yenilemesi dosyayı git'e commit eder (`scripts/weekly-venues.sh`).

## Geri alma (rollback)

Planlanan yol: Vercel'de önceki deployment'a dönmek. Vercel fiyat sayfası "Instant Rollback"i Deployments altında listeliyor (16.12.2026); hangi planlarda olduğunu bu belge ayrıştırmadı. Henüz deploy olmadığı için **denenmedi**.

Koda ait geri alma: `git revert`. Veritabanı şeması için geri alma betiği yok; migration yalnız ileri yönlü (`create … if not exists`). Şema değişikliği öncesi yedek şart.

Docker yolu (`Dockerfile`): `docker build` doğrulanmadı; Docker daemon bu Mac'te çalışmıyor.

## Sağlayıcı kesintisinde davranış

| Bağımlılık | Kesilirse ne olur (koddan) | Doğrulandı mı |
|---|---|---|
| Supabase | Depo hata fırlatır; API 500 verir; başka veriye düşmez. `/api/health` 503 + `db:false` döner | Health 200 yolu doğrulandı; 503 yolu denenmedi |
| iyzico | Checkout başlatma 502 ("ödeme sayfası açılamadı"), sipariş `failed` yapılır. Ödeme kapalıyken (anahtar yok) 503 | Kod okundu; denenmedi |
| iyzico webhook gelmezse | Callback yolu yine çalışır. Webhook imzası iyzico tarafında açılmadıkça gelmez | Kod okundu |
| Overpass API (yeni `/api/places`, commit edilmemiş) | İki halka açık sunucu sırayla denenir; ikisi de yanıt vermezse API 503 "yer verisi alınamadı" döner. SLA yok | Kod okundu; denenmedi |
| OpenStreetMap karoları | Harita boş kalır; plan metni okunur. Karolar hiç önbelleğe alınmaz | Denenmedi |
| Web3Forms | Mesaj gitmez (anahtar zaten yok) | Denenmedi |
| İnternet (kullanıcıda) | Önceden açılan sayfalar ve plan kayıtlı kopyadan açılır | **Doğrulandı** (Playwright Chromium, yerel prod build, ana mühendis) |

## Çevrimdışı

- `public/sw.js` yalnız production'da kaydolur. Ağ öncelikli: `/`, `/trips`, `/trips/:id`, `/explore`, `/saved`, `/places/:id` ve `GET /api/trips/:id`. Statik dosya ve `/photos/` önbellek öncelikli. Harita karoları ve `/stats`, `/payment`, diğer API'ler saklanmaz.
- Doğrulanan: plan oluştu, ağ kapatıldı, sayfa yenilendi → plan, 4 durak ve "İnternet yok" bandı göründü; hiç açılmamış sayfa 503 çevrimdışı mesajı gösterdi.
- Doğrulanmayan: Safari/iOS davranışı, depolama kotası dolması, uzun süreli (günler) çevrimdışı kullanım. `public/photos` 28,5 MB; hepsi önbelleğe girerse depolama etkisi ölçülmedi. IndexedDB yok; Cache Storage kullanılıyor.
- Claude uygulamasının yerleşik tarayıcısı SW kaydını reddetti (ortam sınırı), test bu yüzden Playwright ile yapıldı.
- Durak değiştirme çevrimdışı çalışmaz (ağ ister); yanıt gelince gezinin çevrimdışı kopyası güncellenir.

## Kısmi yazma ve yarış koşulları

| Durum | Koruma | Kanıt |
|---|---|---|
| Callback ve webhook aynı anda | `grant_order`: satır kilidi + `payment_events.event_key` PK; ikinci çağrı `already` | `test:db` eşzamanlılık testi geçti |
| Kullanıcı durak değiştirirken ödeme gelir | `updatePlan` koşullu: paket okunduğundan farklıysa yazılmaz, 409 | `test:db` "a plan update after payment keeps the trip unlocked" geçti |
| Plan, link açıldıktan sonra değişti | `settle` fiyatı yeniden hesaplar; uyuşmazsa `review`, yeni ödeme alınmaz | `settle.test.ts` |
| Ödeme alındı ama sunucu hata verdi | Webhook 5xx döner, iyzico yeniden dener. Callback hata verirse kullanıcı `failed` sayfasına gider; webhook kapalıysa kullanıcı aynı linki yeniden açınca `settle` tekrar çalışır (kod okumasından çıkarım) | **Doğrulanmadı** (gerçek hata enjekte edilmedi) |
| Gezi silinmiş, ödeme gelmiş | `grant_order` siparişi `paid` yapar, `none` döner; sipariş muhasebe için kalır | migration okundu |
| `saveTrip`: önce süresi dolanı sil, sonra yaz | İki ayrı istek; atomik değil. Silme hata verirse kayıt yapılmaz (hata fırlatılır) | Kod okundu |
| Dosya deposu | Geçici dosyaya yaz, sonra atomik `rename`; bozuk dosya boş DB ile ezilmez | Kod okundu. Yalnız yerel |

## Olay (incident) adımları

1. **Tespit:** `/api/health` 200 mü? Değilse yanıttaki `db` ve `payments` alanlarına bak. İzleme/uyarı henüz yok (MISSING); şimdilik elle.
2. **Etkiyi sınırla:** ödeme sorunluysa iyzico anahtarlarını kaldır → checkout "Ödeme şu an kapalı" (503) verir, plan okumak çalışmaya devam eder.
3. **Son deployment şüpheliyse:** önceki deployment'a dön (planlanan; denenmedi).
4. **Veritabanı sorunluysa:** Supabase panelinde proje durumuna bak (Free proje duraklatılmış olabilir). Gerekirse yedekten yeni projeye yükle (yalnız Pro+ otomatik yedek; Free'de kendi dump'ın).
5. **Ödeme uyuşmazlığı (`review` siparişleri):** `payment_orders` içinde `status = 'review'` olanları iyzico panelindeki işlemle karşılaştır; iade/onay elle yapılır. Sandbox'ta gerçek para yok.
6. **Veri sızıntısı şüphesi:** `SUPABASE_SECRET_KEY` ve `APP_SECRET`'i döndür. `APP_SECRET` değişince tüm sahiplikler geçersiz olur (planlara erişim kaybı); bunu bilerek yap.
7. **Kayıt:** ne olduğu, ne zaman, ne yapıldığı — kısa bir not tut (şablon henüz yok).

## Kalan eksikler

- Hata izleme ve uyarı yok. Yalnız `console.error` ve platform günlüğü (Vercel Hobby'de çalışma günlüğü 1 saat; fiyat sayfası, 16.12.2026).
- Yedek geri yükleme provası yok.
- Rollback provası yok.
- Uptime izleyici yok.
