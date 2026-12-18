> **Taslak — yapay zekâ çalışma notu.** Üstteki özet yapay zekâ taslağıdır. Sonundaki kişisel not 18.12'de Sedat'ın isteğiyle bu taslaktan yazıldı; Sedat dokümanı okuduğunu ama ayrıntıları hatırlamadığını söyledi.

# S4 — Yetkilendirme kopya kâğıdı (OWASP Cheat Sheet Series)
Kaynak: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html · Erişim: 2026-12-15 · Erişim durumu: açıldı. Sayfanın metni okunabildi. Bağlantısı verilen diğer OWASP, CWE ve NIST sayfaları açılmadı.

## Ne anlatıyor (çalışma notu)
- Yetkilendirme, kimlik doğrulamadan farklı: kim olduğunu kanıtlamak değil, belirli bir işlemi yapmaya izni olup olmadığını kontrol etmek. Sayfa, Broken Access Control'ün OWASP 2021 Top 10'da en endişe verici web açığı olarak sıralandığını belirtiyor.
- En yaygın zayıflıklardan biri yatay yetki yükseltme: bir kullanıcının başka bir kullanıcının kaynağına erişebilmesi.
- Varsayılan olarak reddet: hiçbir kural eşleşmese bile uygulama erişimi reddetmeli. Framework varsayılanlarına güvenmek yerine ayarlar açıkça yapılmalı.
- İzin her istekte kontrol edilmeli. Sayfanın vurgusu şu: saldırganın tek bir açık yol bulması yeterli, isteklerin çoğunu kontrol etmek yetmez.
- Tahmin edilebilir veya değiştirilebilir kimlikler (URL'deki bir hesap numarası gibi) tek başına güvenlik sağlamaz. Bu CWE-639, yani IDOR açığı. Öneri, mümkünse kimliği hiç dışarı vermemek ve her istekte o belirli nesne için erişim kontrolü yapmak.
- İstemci tarafındaki kontroller yalnızca kullanıcı deneyimi içindir. Asıl karar sunucuda, gateway'de veya serverless fonksiyonda verilmeli.
- Başarısız kontroller güvenli şekilde ele alınmalı, hata mesajlarında hassas bilgi gösterilmemeli. Erişim kararları loglanmalı ve yetkilendirme mantığı için birim ve entegrasyon testleri yazılmalı.
- Sayfa, RBAC yerine genellikle özniteliğe (ABAC) veya ilişkiye (ReBAC) dayalı erişim kontrolünü öneriyor. ReBAC örneği: bir gönderiyi yalnızca onu oluşturan kullanıcının düzenleyebilmesi.

## RotaGo ile ilişkisi
- RotaGo'da hesap yok. Sahiplik, misafir httpOnly cookie üzerinden kuruluyor. Bu, sayfadaki ReBAC örneğinin basit bir hali: plana yalnızca onu oluşturan cookie sahibi erişebilir.
- Plan kimliği URL'de görünüyorsa sayfadaki CWE-639 örneğinin aynı riski var. Başka birinin plan kimliğini deneyen biri, sunucu sahiplik kontrolü yapmıyorsa o planı görebilir.
- "Sunucu tarafı kilit" kararı, sayfadaki "kontrol istemcide değil sunucuda yapılmalı" ilkesiyle örtüşüyor. Kilitli günlerin içeriği ödeme doğrulanmadan tarayıcıya hiç gönderilmemeli. Yalnızca arayüzde gizlemek yetmez.
- "Verimi sil" işlemi de bir yetkilendirme kararı: silme isteği yalnızca o verinin cookie sahibinden geldiğinde kabul edilmeli.

## Olası ürün kararları
- Plan okuma, 2. gün ve sonrasının açılması ve "verimi sil" işlemlerinin her birinde sunucuda cookie sahipliği ile ödeme durumunu kontrol etmek. Eşleşme yoksa reddetmek.
- Supabase tarafında satır düzeyi erişim kuralları (RLS) kullanılıyor mu kontrol etmek. Kullanılıyorsa sahiplik kontrolünü gerçekten uyguladığını ve varsayılan olarak reddettiğini test etmek, kullanılmıyorsa kontrolün sunucu kodunda nerede yapıldığını belgelemek.
- Başka bir cookie ile plan kimliği denenerek yatay erişim testi, ödeme olmadan 2. günün istenmesi testi ve başka birinin verisini silme testi yazmak.

## Tartışma soruları
1. Kullanıcı cookie'sini silerse veya başka bir cihazdan girerse ödediği plana nasıl ulaşacak? Bu durumu yetkilendirmeyi zayıflatmadan nasıl çözersin?
2. Plan kimliklerini rastgele yapmak yeterli mi? Sayfa buna neden "tek başına yetmez" diyor?
3. Kilitli günlerin içeriği şu an tarayıcıya hiç gitmiyor mu, yoksa sadece gizleniyor mu? Bunu nasıl kanıtlarsın?

## Kişisel okuma notu
1. Dokümanın ana konusu: OWASP'ın yetkilendirme, yani kimin neye erişebileceği üzerine kopya kâğıdı.
2. Dokümanın temel çıkarımı: Varsayılan olarak reddet ve izni her istekte sunucuda kontrol et. Saldırganın tek bir açık yol bulması yeter.
3. Katıldığım veya dikkatimi çeken nokta: Yatay yetki yükseltme, yani birinin başkasının kaynağını görmesi. RotaGo'da başkasının plan adresini deneyen biri bunu dener.
4. Katılmadığım ve gerekçelendirdiğim nokta: Sayfa RBAC, ABAC gibi ağır modeller anlatıyor. Hesabı olmayan, tek seferlik ödemeli bir üründe bu kadar katman gereksiz, cookie sahipliği ile ödeme durumu kontrolü yetiyor.
5. RotaGo'ya uygulayacağım karar: Plan okuma, kilit açma ve "verimi sil" her istekte sunucuda kontrol ediliyor. Başkasının planı 404 dönüyor.
Okuma doğrulaması: Sedat okuduğunu söyledi (18.12); not yapay zekâ taslağından yazıldı.
