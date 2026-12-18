> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 05 — Ölçeklenebilirlik yol haritası

> **18.12 güncellemesi:** Bu rapor 16.12'de yazıldı. O günden sonra uygulama Vercel'de canlıya çıktı (https://rotago-six.vercel.app), repo GitHub'da ve CI (tip, lint, test, build, güvenlik taraması) her push'ta çalışıyor. Aşağıdaki "deploy yok, canlı link yok, CI koşmadı" cümleleri bu yüzden eski. Hâlâ geçerli olan: uygulamayı henüz gerçek bir kullanıcı denemedi; testleri Sedat, Codex ve agy (yapay zekâ ajanları) yaptı. Görüşmeler de yapılmadı.


Önce açık söyleyelim: RotaGo bugün bir demo. Hiç yük testi yapılmadı. Aşağıdaki "kaç kullanıcıda ne kırılır" kısmı **planlama senaryosudur**, ölçüm değildir. Ölçülen tek performans verisi paket boyutudur ([07](07-performance-report.md)). QPS, gecikme ve eşzamanlı kullanıcı sayısı: **Ölçülmedi**.

İlke: bir teknolojiyi, çözdüğü sorun bizde ölçülebilir biçimde ortaya çıkmadan ekleme. Her satırda "tetikleyici" bu yüzden var.

## Bugünkü mimarinin ölçekle ilgili özellikleri (koddan)

- Uygulama durumsuz (stateless) çalışır. Durum Supabase'de. Tek istisna: bellek içi istek sayacı (`ratelimit.ts`) ve 15.840 satırlık mekân verisinin bellek önbelleği (`venues.ts`, instance başına).
- `places.json` her çağrıda diskten okunup ayrıştırılıyor (`data.ts`, önbellek yok). Dosya küçük (~47 KB), ama ölçülmedi.
- Plan üretimi senkron ve istek içinde (`POST /api/trips`). Arka plan işi yok.
- Dış bağımlılıklar: Supabase, iyzico, OpenStreetMap karoları.

## Kavram değerlendirmesi

Durum sütunu: **Var** = kodda mevcut. **Platform** = kullanacağımız hosting sağlıyor (henüz deploy yok, bu yüzden "sağlayacak"). **Yok** = yok.

| Kavram | Çözdüğü sorun | RotaGo'da var mı | Şimdi haklı mı | Tetikleyici ölçü |
|---|---|---|---|---|
| Kubernetes | Çok sayıda konteynerin yönetimi | Yok | Hayır | Birden çok servis ve kendi altyapımızı işletme ihtiyacı |
| Yük dengeleyici (load balancer) | Trafiği instance'lara dağıtmak | Platform (Vercel dağıtım ağı; Vercel fiyat sayfasında "Traffic Load Balancing" listeli) | Ek iş yok | Kendi sunucumuza geçersek |
| Connection pooling | Çok bağlantıyı DB'de tutmamak | `supabase-js` HTTP (PostgREST) kullanıyor; doğrudan Postgres bağlantısı yok. Supabase fiyat sayfasında "Pooler" bağlantı limitleri listeli | Ek iş yok | Doğrudan Postgres bağlantısına geçersek veya "too many connections" görürsek |
| Read replica | Okuma yükünü DB'den ayırmak | Yok | Hayır | DB CPU'su okuma yüzünden sürekli yüksek |
| Partitioning | Büyük tabloyu parçalara bölmek | Yok | Hayır | `analytics_events` milyonlarca satıra ulaşınca (zamana göre) |
| Sharding | Veriyi birden çok DB'ye bölmek | Yok | Hayır | Tek Postgres yazma kapasitesi dolarsa. Çok uzak |
| Kafka | Yüksek hacimli olay akışı | Yok | Hayır | Olay hacmi doğrudan insert'i aşarsa |
| RabbitMQ | Görev kuyruğu, güvenilir mesajlaşma | Yok | Hayır | Yavaş işleri (e-posta, PDF) istek dışına almak gerekirse |
| Amazon SQS | Yönetilen kuyruk | Yok | Hayır | RabbitMQ ile aynı |
| DynamoDB | Anahtar-değer, çok yüksek yazma | Yok | Hayır | Postgres'in modeliyle karşılanamayan erişim kalıbı. Yok |
| Dağıtık önbellek (Redis/Upstash) | Instance'lar arası paylaşılan sayaç/önbellek | Yok. İstek sınırı bellek içi | **Sınırlı** | Gerçek trafikle deploy; sınırın instance başına olması kötüye kullanıma izin veriyorsa |
| Serverless | Kullandığın kadar öde, otomatik ölçek | Platform (Vercel Functions planlanan) | Evet, planlanan | Deploy |
| RPC | Servisler arası çağrı | Yok (tek monolit). Postgres fonksiyonları `rpc()` ile çağrılıyor: `grant_order`, `delete_owner` | Mevcut kullanım yeterli | Ayrı servis ayrılırsa |
| WebSockets | Sunucudan anlık itme | Yok | Hayır | Ortak düzenleme/canlı güncelleme özelliği gelirse |
| Long polling | Anlık güncellemeyi HTTP ile taklit etmek | Yok | Hayır | WebSocket mümkün değilse |
| Short polling | Periyodik durum sorgusu | Yok (ödeme sonucu yönlendirmeyle döner) | Hayır | Webhook gecikirse sonuç sayfasında durum sorgusu |
| Circuit breaker | Çöken bağımlılığı tekrar tekrar çağırmamak | Yok | Hayır | iyzico veya Supabase kesintisi istekleri uzun süre asıyorsa |
| Retry | Geçici hatayı yeniden denemek | Kısmen: iyzico webhook'u 5xx'te iyzico yeniden dener (kod 500 döner). Kendi istemci tarafı yeniden deneme yok | Kısmen | Geçici Supabase hatası oranı ölçülürse |
| Backpressure | Aşırı yükte yeni işi reddetmek | Kısmen: istek sınırı 429 döner | Kısmen | Sınır dağıtık olunca |
| Graceful degradation | Parça bozulunca kalanı sürdürmek | Kısmen: çevrimdışı okuma, ödeme kapalıyken 503 mesajı, harita yoksa plan yine okunur | Evet (var) | Yeni bağımlılık eklenirse |
| Önbellek (caching) | Tekrarı ucuza getirmek | Kısmen: SW (statik dosya, fotoğraf, sayfa), venues bellek önbelleği. `places.json` önbelleksiz | Evet | Gecikme ölçülürse |
| CDN | Statik dosyayı kullanıcıya yakın sunmak | Platform (Vercel) | Ek iş yok | Deploy |
| Görsel optimizasyonu | Büyük fotoğrafları küçültmek | Yok (görsel optimizasyonu yapılmadı): `public/photos` 25 JPG, 28,5 MB, en büyüğü 1,88 MB | **Evet, ilk iş** | Mobil veride yavaş yükleme ölçülürse. Ölçülmedi |
| Dinamik içe aktarma | İlk yükü küçültmek | Var: Leaflet `import("leaflet")` ile tembel (`TripMap.tsx`) | Evet | |
| İzleme / uyarı | Sorunu kullanıcıdan önce görmek | Yok (yalnız `/api/health`) | **Evet, deploy ile birlikte** | İlk gerçek kullanıcı |
| Yedekleme | Veri kaybına karşı | Supabase planına bağlı. Bkz. [06](06-reliability-and-recovery.md) | **Evet** | Gerçek ödeme verisi |

## Aşamalar (planlama senaryoları, ölçülmedi)

"Kullanıcı" = aylık aktif kullanıcı (MAU). Dönüşüm, gezi başına istek sayısı ve gün içi dağılım **bilinmiyor**; bu yüzden QPS tahmini verilmedi. Plan sınırları: Vercel ve Supabase sayfalarından (16.12.2026) alındı, [09](09-cost-analysis.md).

| Aşama | Varsayım | İlk zorlanacak yer (akıl yürütme, ölçüm değil) | Yapılacak |
|---|---|---|---|
| **Demo** (onlarca kişi, 17–20.12) | Sandbox ödeme, Sedat izliyor | Deploy yok. Supabase Free proje 1 hafta etkinlik olmazsa duraklar. Fotoğraflar ağır | Deploy onayı; Supabase'i uyandır; demo öncesi canlı sayfayı elle gez |
| **100** | Gerçek insanlar, hâlâ sandbox | Hata fark edilmez (izleme yok). Vercel Hobby ticari kullanıma izin vermez ([09](09-cost-analysis.md)) | Hata izleme; `npm audit` sonucu; CSP; yedek |
| **1.000** | Canlı ödeme açılabilir | Bellek içi sınır yetersiz kalır. Gerçek para → Vercel Pro gerekir. Supabase Free 500 MB ve duraklama riski | Dağıtık sınırlayıcı; Supabase Pro; canlı iyzico; webhook imzası; yük testi (k6/autocannon) |
| **10.000** | Düzenli trafik | `analytics_events` büyür; `/stats` yalnız son 20.000 olayı okur. `places.json` her istekte okunur. Fotoğraf aktarımı | Olay tablosunu arşivle/partition; katalogu bellekte önbellekle; görselleri optimize et; DB indekslerini gerçek sorgularla gözden geçir |
| **100.000** | Mevsimsel zirveler | DB okuma/yazma ve bağlantı limitleri; rota/mesafe tahmininin yetersizliği; tek bölge | Daha büyük Supabase hesaplama; gerekirse read replica; gerçek rota sağlayıcısı; sorgu bazlı önbellek; olay akışını ayır |
| **1.000.000** | Büyük ölçek | Bugünkü mimari bu aşama için tasarlanmadı. Hangi bileşenin kırılacağı **bilinmiyor** | Yeniden mimari değerlendirmesi: kuyruk, ayrı olay hattı, bölgesel dağıtım. Bu aşamada Kubernetes/Kafka gibi araçlar ancak ölçülmüş bir darboğaz varsa konuşulur |

## Sonuç

Şimdilik eklenecek şeyler küçük ve ucuz: hata izleme, dağıtık istek sınırı, görsel optimizasyonu, yedek. Kubernetes, Kafka, RabbitMQ, SQS, DynamoDB, sharding, WebSocket ve devre kesici bugünkü ihtiyaca göre gereksiz ve erteleniyor; tetikleyiciler yukarıda.
