# 05 — Genel Kullanılabilirlik ve Sadelik Araştırması

**Erişim Tarihi:** 15 Aralık 2026 | **Tam Tablo:** `usability-problems.csv` (25 UX sorunu, Nielsen sezgisel eşleştirmesi)

## 1. Seyahat Uygulamaları Gerçekten Kolay Kullanılıyor mu?

Veriler net bir **"Hayır"** yanıtı veriyor. 339 yorumluk veri setinde kullanılabilirlik, arayüz şişkinliği ve performans 59 bahisle en büyük şikâyet kategorisidir. Kullanıcılar özellikle şu beş noktada tıkanıyor:
1. **Aşırı özellik ve "kokpit" bunalımı:** Wanderlog'un tek ekranda liste, harita, otel reklamı, kontrol listesi ve Pro tekliflerini yığması ilk kez gelen kullanıcıyı yoruyor (`P1-R016`, `P2-B-087`).
2. **İpucu/reklam kesintileri:** Wanderlog'da 10 dakikada ~100 kez çıkan "Biliyor muydunuz?" baloncukları (`P2-A-006`, `P2-A-010`) ve Moovit'te kapatılamayan tam ekran reklamlar (`P2-A-098`) doğrudan silme nedeni.
3. **Kırılgan mobil etkileşim:** Liste kaydırırken haritanın zıplaması, sürükle-bırak yaparken sıranın kaymaması (`P2-A-045`), tek elle ulaşılamayan üst köşe butonları ve yanlışlıkla silme (`P2-A-066`).
4. **Sürekli uygulama değiştirme (App-Hopping):** Gezginler ortalama 4 uygulama arasında (Instagram/TikTok -> Google Maps -> Notlar/Sheets -> WhatsApp) kopyala-yapıştır yapıyor (`P2-B-064`, `P2-B-080`).
5. **Kayıt ve izin duvarları:** İlk değeri göstermeden hesap istemek (`Layla`, `Polarsteps`) veya tüm fotoğraf galerisine erişim zorlamak (`P2-A-029`) anında güven kırıyor.

## 2. Nielsen Sezgisellerine Göre Rakip UX Sorunları Tablosu (İlk 18 Örnek)

| Ürün | UX Sorunu | Kullanıcı Kanıtı | Etki | Ciddiyet | Önerilen RotaGo Çözümü |
|---|---|---|---|---|---|
| Wanderlog | Kokpit hissi veren aşırı yoğun arayüz ve karışık listeler/planlar | P1-R016, P2-B-087 | İlk kez kullananlarda bilişsel yük ve terk | Yüksek | Plan, Harita ve Bugün sekmelerini net ayır; ana ekranda max 3 eylem |
| Wanderlog | Her eylemde 10 dk içinde onlarca "Biliyor muydunuz?" ipucu pop-up'ı | P2-A-006, P2-A-010 | Uygulamayı 10 dakikada silme riski | Yüksek | Sıfır zorlayıcı ipucu pop-up'ı; yalnızca bağlamsal tek satır boş durum ipucu |
| Wanderlog | 30+ günlük veya yoğun gezilerde hem mobil hem webde ciddi yavaşlama/donma | P2-A-011, P2-B-091, P2-B-092 | Düzenleme ve seyahat sırası terk | Kritik | Gün bazlı sanal listeleme (lazy render) ve hafif JSON state mimarisi |
| Wanderlog | Liste kaydırırken haritanın kullanıcı istemeden zıplayıp odak değiştirmesi | Reddit r/JapanTravelTips (Faz 2 UX) | Mobil haritada yön ve bağlam kaybı | Yüksek | Liste kaydırmada haritayı taşıma; yalnızca ilgili pini vurgula (highlight) |
| Wanderlog | Açılış saati hatalı olduğunda kullanıcının düzeltebilme/bildirme düğmesi olmaması | P2-A-005 | Boşa rota değişikliği ve güven kaybı | Yüksek | Her mekan kartında tek tıkla "Saat/Fiyat Hatalı Bildir" butonu |
| Mindtrip | Sayfanın rastgele yenilenip saatlerce düzenlenen plan sırasını karıştırması | P2-A-049 | Saatlik emeğin kaybı ve kalıcı güvensizlik | Kritik | Optimistic autosave + yerel taslak önbelleği + tek tıkla Geri Al (Undo) |
| Mindtrip | Seyahat sırasında "Bugün" görünümü eksikliği; o günün duraklarını bulmak zor | P2-A-050 | Seyahat sırasında Google Maps'e kaçış | Kritik | Uygulama açılışında aktif gezi varsa doğrudan tek elli "Bugün Modu" kartı |
| Layla | Sohbette kabul edilen otel değişikliğinin yapısal plana işlenmemesi | P2-A-057 | YZ'ye karşı kontrolsüzlük ve hayal kırıklığı | Yüksek | Sohbet yerine doğrudan deterministik kart düzenleme + anlık state güncelleme |
| Layla | Web'de oluşturulan gezinin mobil hesapla senkronize olmaması | P2-A-058 | Cihaz değişiminde plan kaybı | Orta | Guest-first taslağı tek Supabase magic-link / Google OAuth ile kayıpsız birleştirme |
| Stippl | Güncelleme sonrası kayıtlı mekanların silinmesi ve tarih/gece kayması | P2-A-041, P2-A-043 | Kritik veri kaybı ve 1 yıldız yorumlar | Kritik | Şema göçlerinde geriye dönük uyumluluk + veriyi dışa aktarma (JSON/PDF) |
| Stippl | Sürükle-bırak yaparken numaranın değişip gerçek sıranın değişmemesi | P2-A-045 | Düzenleme felci | Orta | Klavye/dokunmatik erişilebilir ↑/↓ taşıma + deterministik sıra güncelleme |
| Stippl | Tarih/destinasyon silme ve düzenlemenin zorluğu, yardım rehberi eksikliği | P2-A-047 | İlk planda tıkanma ve terk | Yüksek | Her kartta açık "Değiştir / Başka Güne Taşı / Kaldır" menüsü |
| Visit A City | Öğrenirken 3 kez yanlışlıkla tüm planı silme ve PDF yazdırma yerini bulamama | P2-A-066 | Kaza ile veri kaybı | Yüksek | Silme onayı + 8 saniyelik "Geri Al" toast bildirimi + üst çubukta net PDF butonu |
| Visit A City | Günlük öğle yemeği molası slotu olmaması ve günler arası taşıma zorluğu | P2-A-065 | Gerçekçi olmayan sıkışık günler | Orta | Otomatik yemek/dinlenme tampon slotları + tüm günler özet görünümü |
| Tripomatic | Yeniden tasarımda 1 güne kilitlenen görünüm ve acele anlarda karmaşık menüler | P2-A-087, P2-A-088 | Çok günlük dengeleme ve sokak kullanımında başarısızlık | Yüksek | Üstte yatay "Gün 1 | Gün 2 | Gün 3" tek dokunuşlu sekmeler |
| TripIt | Biyometrik/passkey girişin kaldırılması ve çevrimdışı boş ekran açılması | P2-A-013, P2-A-015 | Havalimanı/sokakta plana erişememe | Kritik | Yerel IndexedDB/LocalStorage önbelleğiyle çevrimdışı anında açılan Bugün ekranı |
| Polarsteps | Devam etmek için tüm fotoğraf galerisine tam erişim zorlaması | P2-A-029 | Gizlilik tepkisi ve anında silme | Kritik | Minimum izin ilkesi: konum/dosya izni yalnızca ilgili butona basınca istenir |
| Lambus | Mekan aramanın seçili şehre daraltılmayıp tüm dünyayı döndürmesi | P2-A-080 | Yanlış şehir/pin ekleme hatası | Orta | Arama kutusunu varsayılan olarak aktif destinasyon (İstanbul bbox) ile sınırla |

## 3. RotaGo'nun Kesinlikle Kaçınması Gereken 15 Kullanılabilirlik Hatası

1. **1. Gün planını göstermeden kayıt/giriş duvarı koymak.**
2. **Ekranda aynı anda 3'ten fazla birincil eylem veya "kokpit" paneli göstermek.**
3. **Art arda gelen "Biliyor muydunuz?" eğitim pop-up'ları göstermek.**
4. **Liste kaydırılırken harita kamerasını kullanıcı istemeden hareket ettirmek.**
5. **Silme veya aktivite değiştirme işleminde "Geri Al (Undo)" sunmamak.**
6. **Tek bir durak değiştirildiğinde tüm günü veya kullanıcının eklediği yerleri silmek.**
7. **Aktif gezi varken kullanıcıyı "Bugün Modu" yerine karmaşık plan düzenleme ekranına atmak.**
8. **Mekan aramasını aktif şehre (İstanbul) daraltmayıp dünya sonuçları döndürmek.**
9. **Türkçe karakter (Kadikoy/Kadıköy, Bogaz/Boğaz) aramalarını eşleştirememek.**
10. **Hatalı saat/fiyat için kullanıcıya "Hata Bildir" düğmesi sunmamak.**
11. **Karanlık modu veya kendi verine çevrimdışı erişimi ödeme duvarına kilitlemek.**
12. **Paylaşılan bir gezi linkini açan arkadaştan hesap oluşturma veya uygulama indirme istemek.**
13. **Yükleme sırasında boş dönen spinner göstermek (ne hesaplandığını açıklamamak).**
14. **Jenerik "Bir şeyler ters gitti" hatası verip kullanıcının taslağını kaybetmek.**
15. **Güneş ışığı altında okunmayan düşük kontrastlı gri metinler ve küçük dokunma hedefleri (<44px) kullanmak.**
