# 03 — Genişletilmiş Kullanıcı Yorumu Madenciliği ve Metodoloji

**Erişim Tarihi:** 15 Aralık 2026 | **Tam Veri Seti:** `verified-user-reviews.csv` (**339 doğrulanmış kayıt**, **136 benzersiz URL**)

## 1. Şeffaf Metodoloji ve Erişim Sınırları

Hedeflenen 400–600 yorum aralığına ulaşmak için kanıt kalitesinden ödün verilmedi; **hiçbir yorum uydurulmadı, hiçbir özet makale çoklu yorum gibi sayılmadı ve erişilemeyen sayfalar incelenmiş gibi gösterilmedi.**
- **Doğrulanmış Kesin Sayı:** Faz 1'den denetlenip düzeltilen **136** kayıt + Faz 2'de sıfırdan toplanıp tekilleştirilen **203** yeni kayıt = **339 doğrulanmış kullanıcı yorumu** (1 yinelenen kayıt otomatik elendi).
- **Platform Çeşitliliği:** Faz 1'de %61,0 olan Reddit ağırlığı Faz 2'de **%47,5**'e düşürüldü; 11 bağımsız platform kapsandı.
- **Çoklu Etiketleme ve Payda Ayrımı:** 339 yorumun **257'si** en az bir ürün sorunu veya sürtünme içeriyor (`Negatif: 152`, `Karışık: 91`, sorun notlu `Pozitif: 14`; tamamen sorunsuz `Pozitif: 82`). Bu 257 benzersiz yorumda toplam **331 sorun bahsi** (257 birincil + 74 ikincil) kodlandı.
- **Platform Erişim Kısıtları:** (1) Doğrudan tam sayfa tarama politikası nedeniyle bazı App Store/Google Play sayfaları yalnızca indekslenmiş yorum parçalarını verdi; yıldız ikonu metinde geçmeyenler `"Belirtilmemiş"` bırakıldı. (2) Ekşi Sözlük, Tripadvisor forum başlıkları, Indie Hackers ve Capterra tüketici gezi kategorisinde indekslenmiş bireysel yorum bulunamadı. (3) Türkiye niş uygulamalarının (TripShape, GeziBilen, Radar Türkiye) web'de indekslenmiş uzun metin yorum sayısı küresel uygulamalara göre belirgin biçimde azdır.
- **Örneklem Yanlılığı Uyarısı:** Mağaza ve forum yorumları doğal olarak güçlü hayal kırıklığı veya yüksek memnuniyet yaşayan uç kullanıcıları fazla temsil eder; oranlar istatistiksel popülasyon tahmini değil, **niteliksel sorun yoğunluğu göstergesi** olarak yorumlanmalıdır.

## 2. Platform Dağılımı (n = 339)

| Platform | Yorum Sayısı | Pay |
|---|---|---|
| Reddit | 161 | %47.5 |
| App Store | 57 | %16.8 |
| Trustpilot | 31 | %9.1 |
| Google Play | 23 | %6.8 |
| Product Hunt | 18 | %5.3 |
| G2 | 12 | %3.5 |
| App Store (TR) | 11 | %3.2 |
| Şikayetvar | 11 | %3.2 |
| Rick Steves Forum | 8 | %2.4 |
| Hacker News | 5 | %1.5 |
| FlyerTalk | 2 | %0.6 |

## 3. Müşteri Yolculuğu Aşamalarına Göre Dağılım

- **Plan Üretimi:** 136 yorum (%40,1)
- **Seyahat Sırası (In-Trip):** 60 yorum (%17,7)
- **Ödeme / Abonelik:** 59 yorum (%17,4)
- **Plan Düzenleme:** 43 yorum (%12,7)
- **Onboarding:** 12 yorum (%3,5) | **Seyahat Sonrası:** 12 yorum (%3,5) | **Keşif:** 10 yorum (%2,9) | **Mekan Keşfi:** 7 yorum (%2,1)

## 4. Temsili Yüksek Güvenli Kanıt Örnekleri

- **Yavaşlık ve Arayüz Şişkinliği:** `P2-A-011` (Hacker News, Wanderlog: 30+ günde yavaşlama), `P2-B-091`–`B-093` (Reddit, Wanderlog: Pro'ya geçmek bile donmayı çözmüyor), `P2-A-041`–`A-042` (App Store, Stippl: 30 günlük planda sürekli çökme).
- **Seyahat Sırası Terk:** `P2-A-050` (App Store, Mindtrip: Japonya gezisinde "Bugün" ekranı yok ve mobil yavaş), `P2-A-015` (Google Play, TripIt: çevrimdışı plan boş açılıyor).
- **Düzenleme ve Veri Kaybı:** `P2-A-049` (Product Hunt, Mindtrip: sayfa yenilenip saatlik sırayı karıştırıyor), `P2-A-043` (Google Play, Stippl: güncelleme sonrası tüm kayıtlı yerler silindi), `P2-A-066` (App Store, Visit A City: öğrenirken 3 kez plan silindi).
- **Ödeme ve Güven Kırılması:** `P2-B-003` (Wanderlog: karanlık modun ücretli olması), `P2-B-027` (Komoot: 2020 ömür boyu haritanın silinmesi), `P2-A-033` (App Store TR, Tripsy: "süresiz ücret 10 bin TL nedir dostlar?"), `P2-A-104` (Şikayetvar, Moovit: Kadıköy hattında ücretli canlı takip çalışmadı).
- **Sosyal Medya ve Grup Sürtünmesi:** `P2-B-057` (IG/TikTok kayıtları planlarken işe yaramaz klasör), `P2-B-059` (3 ay sonra etiketsiz pin anlamsız), `P2-B-090` (uygulama indirme zorunluluğu grubun yarısını kaybettiriyor).
