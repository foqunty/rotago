> **Taslak — yapay zekâ çalışma notu.** Bu dosya Sedat'ın kişisel okuması değildir. NEXA kuralı: "AI özeti okumak sayılmaz." Aşağıdaki 5 satırlık kişisel not Sedat tarafından doküman okunduktan sonra kendi cümleleriyle doldurulacak.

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

## Kişisel okuma notu (Sedat dolduracak)
1. Dokümanın ana konusu: _bekliyor_
2. Dokümanın temel çıkarımı: _bekliyor_
3. Katıldığım veya dikkatimi çeken nokta: _bekliyor_
4. Katılmadığım ve gerekçelendirdiğim nokta: _bekliyor_
5. RotaGo'ya uygulayacağım karar: _bekliyor_
Okuma doğrulaması: BEKLİYOR
