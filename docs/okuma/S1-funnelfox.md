> **Taslak — yapay zekâ çalışma notu.** Bu dosya Sedat'ın kişisel okuması değildir. NEXA kuralı: "AI özeti okumak sayılmaz." Aşağıdaki 5 satırlık kişisel not Sedat tarafından doküman okunduktan sonra kendi cümleleriyle doldurulacak.

# S1 — 2026'da web2app funnel kalıpları (FunnelFox blog)
Kaynak: https://blog.funnelfox.com/web2app-funnel-patterns-2026/ · Erişim: 2026-12-15 · Erişim durumu: açıldı. Yazının metni okunabildi. Görseller, uygulamaların tam funnel bağlantıları ve yazıda geçen "Part 2" açılmadı.

## Ne anlatıyor (çalışma notu)
- Yazı beş uygulamanın web akışını adım adım inceliyor: Fastic, Lasta Fit, Flirtist, Nebula ve Babbel. Yazar bir funnel aracı şirketinden, yazı da kendi ürününün demosuna çağrıyla bitiyor.
- Ortak kalıplar: kullanıcının hedefi en başta soruluyor. 20-60 ekranlık uzun quiz'ler bağlılık kurmak için kullanılıyor. Sorular arasına örnek, rahatlatma ve sosyal kanıt ekranları konuyor.
- Ödeme ekranı "hazır bir sonuca erişim" olarak sunuluyor: fiyat, kullanıcı plan önizlemesini veya sonucu gördükten sonra çıkıyor.
- Aciliyet genellikle risk azaltmayla birlikte kullanılıyor: sayaç ve indirim yanında para iade garantisi ve açık ödeme koşulları var. Ödemeden hemen önce puanlar, yorumlar, güvenlik rozetleri ve SSS gösteriliyor.
- Babbel fiyattan önce hesap ve e-posta doğrulaması istiyor. Yazar bunun güçlü bir marka için işe yaradığını, daha hızlı ürünlerde büyük bir kayıp noktası olabileceğini söylüyor. Babbel'in ödeme sayfasında 20 günlük para iade garantisi var.
- Nebula'da sonuç önizlemesi gösterilip ana kısımlar kilitleniyor. Kullanıcı deneme fiyatını kendisi seçiyor. Ayrılmaya çalışana gizli bir 1 euro deneme teklifi çıkıyor. Yazar bunun tam fiyatı sonradan kabul etmeyi zorlaştırabileceğini not ediyor.
- Fastic fiyatı günlük tutar olarak gösteriyor ve geri sayım kullanıyor. Yazarın kendi önerisi: "planın hazır" diyorsan ödemeden önce kısa da olsa göster.

## RotaGo ile ilişkisi
- "Ödeme ekranı hazır sonuca erişim" kalıbı RotaGo'nun modeline çok yakın: 18 soru, ardından 1. gün ücretsiz ve tam plan ödemeyle açılıyor. Fark şu: RotaGo'da önizleme gerçek bir günün planı, kısa bir özet değil.
- İncelenen uygulamaların hepsi abonelik veya otomatik yenilenen deneme satıyor. RotaGo'da abonelik yok. Bu yüzden "açık yenileme koşulları" gibi önerilerin RotaGo'da karşılığı daha basit: tek seferlik tutarın açıkça yazılması.
- Babbel'in fiyattan önce hesap açtırması ve e-posta toplanması, RotaGo'nun hesapsız ve misafir cookie ile çalışan modeline uymuyor. KVKK açısından da toplanan veri az tutuluyor.
- Yazıdaki geri sayımlar, gerçek bir süreye dayanmıyorsa O4'teki fake urgency tanımına girer. Yazı bunu belirtmiyor. Gizli indirim ve "kullanıcıların yalnızca %3'ü" gibi mesajlar O4'ün tanımlarına doğrudan girmese de RotaGo'nun dürüst etiket ilkesiyle uyuşmuyor. RotaGo bunları bir ürün tercihi olarak kullanmayabilir.

## Olası ürün kararları
- Ödeme ekranında kalan günler için plan içeriği vermeyen bir özet göstermek: örneğin sunucunun hesapladığı gün ve durak sayısı. Kilitli günlerin içeriği tarayıcıya gönderilmemeli (S4 ve sunucu tarafı kilit kararı).
- Paywall A/B testinde varyantları yalnızca dürüst sunum farklarıyla sınırlamak (örneğin toplam fiyat ile gün başına düşen fiyat). Sayaç veya gizli indirim içeren varyant kullanmamak.
- Ödemeden önce kısa bir SSS eklemek: abonelik yok, tek seferlik ödeme, veriler nasıl silinir.

## Tartışma soruları
1. Bu yazı bir funnel aracı satan şirketin blogunda yayımlanmış. Önerilerine ne kadar güvenirsin, hangi iddialar veriye dayanıyor?
2. Yazar uzun quiz'lerin bağlılık kurduğunu söylüyor. RotaGo'nun 18 sorusu bilinçli olarak mı kısa, yoksa henüz test edilmedi mi?
3. Para iade garantisi bu uygulamalarda güven oluşturuyor. Tek seferlik bir dijital planda iade politikası olmalı mı, olmalıysa nasıl kötüye kullanımı önlersin?

## Kişisel okuma notu (Sedat dolduracak)
1. Dokümanın ana konusu: _bekliyor_
2. Dokümanın temel çıkarımı: _bekliyor_
3. Katıldığım veya dikkatimi çeken nokta: _bekliyor_
4. Katılmadığım ve gerekçelendirdiğim nokta: _bekliyor_
5. RotaGo'ya uygulayacağım karar: _bekliyor_
Okuma doğrulaması: BEKLİYOR
