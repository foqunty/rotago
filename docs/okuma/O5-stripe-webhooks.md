> **Taslak — yapay zekâ çalışma notu.** Üstteki özet yapay zekâ taslağıdır. Sonundaki kişisel not 18.12'de Sedat'ın isteğiyle bu taslaktan yazıldı; Sedat dokümanı okuduğunu ama ayrıntıları hatırlamadığını söyledi.

# O5 — Stripe webhook olaylarını almak (Stripe Docs)
Kaynak: https://docs.stripe.com/webhooks · Erişim: 2026-12-15 · Erişim durumu: açıldı. Ana sayfa metni ve kod örnekleri okunabildi. İçeriden bağlantı verilen alt sayfalar (sorun giderme, olay listeleri) açılmadı.

## Ne anlatıyor (çalışma notu)
- Webhook, Stripe'ın hesaptaki bir olayı (örneğin başarılı bir ödeme) uygulamanın HTTPS adresine JSON olarak göndermesi. Ödeme gibi asenkron sonuçları öğrenmenin yolu bu.
- Handler'ın üç işi var: POST isteğini almak, isteğin gerçekten Stripe'tan geldiğini imza ile doğrulamak ve karmaşık işlemlerden önce hızlıca 2xx yanıtı dönmek.
- İmza `Stripe-Signature` başlığında geliyor ve uç noktaya özel bir gizli anahtarla doğrulanıyor. Doğrulama ham istek gövdesi üzerinde yapılıyor. Framework gövdeyi değiştirirse (örneğin JSON'a çevirip geri yazarsa) doğrulama başarısız oluyor.
- Tekrar saldırısına (replay) karşı imzalı veride bir zaman damgası var. Stripe kütüphanelerinde varsayılan tolerans 5 dakika. Dokümana göre toleransı 0 yapmak bu kontrolü tamamen kapatıyor.
- Aynı olay birden fazla kez gelebilir. Doküman, işlenen olay kimliklerinin kaydedilmesini ve tekrar gelenlerin işlenmemesini öneriyor.
- Olayların sırası garanti değil. Olayın `created` zamanı sıralama veya tekrar tespiti için kullanılmamalı.
- Teslim edilemeyen olaylar canlı modda 3 güne kadar tekrar deneniyor. Sandbox'ta ise birkaç saat içinde 3 kez deneniyor.
- Diğer öneriler: yalnızca gereken olay türlerini dinlemek, olayları asenkron bir kuyrukla işlemek, webhook rotasını CSRF korumasından muaf tutmak ve imza anahtarını belirli aralıklarla değiştirmek.

## RotaGo ile ilişkisi
- RotaGo Stripe değil, iyzico sandbox kullanıyor. Başlık adları, tolerans süresi ve tekrar deneme takvimi Stripe'a özgü, iyzico için geçerli olduğu varsayılamaz. Taşınabilir olan kavramlar.
- RotaGo'daki "webhook HMAC imza kontrolü" kararı, dokümandaki imza doğrulama ilkesinin aynısı. İmza ham gövde üzerinde hesaplanmazsa doğru istekler bile reddedilebilir.
- "Sunucu tarafı kilit" kararı, ödeme sonucunun tarayıcıya dönüş adresine değil, doğrulanmış webhook'a dayanması gerektiği anlamına geliyor. Doküman, imzasız bir isteğin sahte sipariş tamamlatabileceğini veya erişim açtırabileceğini açıkça söylüyor.
- Tek seferlik ödemede tekrar gelen bir olay planı iki kez açmak gibi bir sorun çıkarmasa da, ödeme kaydını iki kez yazabilir. Bu yüzden olay veya ödeme kimliğiyle tekrar kontrolü gerekli.

## Olası ürün kararları
- Planın tam halinin kilidini yalnızca imzası doğrulanmış ve daha önce işlenmemiş bir ödeme olayıyla açmak. Başarı sayfasına gelinmesini tek başına yeterli saymamak.
- Ödeme olaylarını Supabase'de ödeme veya olay kimliği tekil olacak şekilde saklamak ve tekrar gelen olayı sessizce atlamak.
- iyzico dokümanında imza başlığı, ham gövde gereksinimi, zaman damgası ve tekrar deneme davranışının karşılığını kontrol edip bir sayfalık not çıkarmak.

## Tartışma soruları
1. Webhook gecikirse kullanıcı ödeme yaptığı halde planı kilitli görür. Bu arada ona ne gösterirsin, kilidi istemci tarafında geçici olarak açmak güvenli olur mu?
2. iyzico'nun imza ve tekrar deneme davranışı Stripe'tan farklıysa, Stripe dokümanından aldığın hangi kararlar geçersiz kalır?
3. Dokümandaki IP izin listesi önerisini RotaGo'nun barındırma ortamında uygulayabilir misin? Uygulayamazsan riski nasıl kapatırsın?

## Kişisel okuma notu
1. Dokümanın ana konusu: Stripe'ın ödeme olaylarını webhook ile uygulamaya nasıl gönderdiği ve bunun nasıl doğrulanacağı.
2. Dokümanın temel çıkarımı: Ödeme sonucuna başarı sayfasından değil, imzası doğrulanmış webhook'tan güven. İmza ham gövde üzerinde kontrol ediliyor, aynı olay tekrar gelebilir.
3. Katıldığım veya dikkatimi çeken nokta: Toleransı 0 yapmanın tekrar saldırısı kontrolünü tamamen kapatması. Küçük bir ayarın güvenliği bu kadar değiştirmesi dikkatimi çekti.
4. Katılmadığım ve gerekçelendirdiğim nokta: IP izin listesi önerisi. Listenin bakımı gerekiyor; iyzico adresini değiştirirse ödeme yapan kullanıcı sessizce kilitli kalır. İmza ve tekrar kontrolünü yeterli buldum.
5. RotaGo'ya uygulayacağım karar: Kilit yalnız imzası doğrulanmış ve daha önce işlenmemiş bir ödemeyle açılıyor. Aynısını iyzico'da yaptım.
Okuma doğrulaması: Sedat okuduğunu söyledi (18.12); not yapay zekâ taslağından yazıldı.
