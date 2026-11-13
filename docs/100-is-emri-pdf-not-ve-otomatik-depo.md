# İş emri PDF, planlama notu ve otomatik depo — 12.11.2026

## PDF

Kullanıcının Desktop üzerindeki blank.pdf, yarı mamül.pdf, fason.pdf ve kaplamasız mamül.pdf örnekleri incelendi. Dört çıktı türü; logo, iş emri QR kodu, ürün/sipariş bilgileri, üretim-tüketim tablosu, malzeme açıklama bölümü ve operasyon tablosuyla hazırlanır. Blank/yarı mamulde saha gerçekleşme ve kontrol/onay bölümleri de vardır. İndirilen belge Mikro'daki mevcut iş emri verisini okur, üretim bildirimi oluşturmaz.

Bağlı iş emri satırlarında PDF indir ve form türü seçimi vardır. Mevcut form önizlemesine de indirme eklendi. PDF seçimi otomatik belirlenebilir veya dört formdan biri seçilebilir. Otomatik seçim eski standart koddaki kaplama hanesini kullanır; bu bir kod güncellemesi değildir. Özel ürünlerde uygun fiziksel form gerektiğinde elle seçilebilir.

ÖZEL ÜRÜNDÜR: 181 ile başlayan eski ürünler; 10 rakamlı yeni özel ürünler ve soğutma/sol diş/YM/BL ekli özel kodlar. Bağlı gerçek satış siparişinin mamulü özel ise ortak standart yarı mamul iş emri formunda da uyarı vardır. Doğrulanmış sipariş bağlantısı olmayan standart yarı mamul yalnız özel bir üründe kullanılabilir diye otomatik özel sayılmaz. Büyük uyarı yarı mamul dahil tüm form türlerinde uygulanır.

Türkçe fontlar Windows Arial dosyalarından PDF'ye gömülür. Sunucuda Windows Fonts gerekir. PDFKit ve QRCode bağımlılıkları eklendi. Örnek dört PDF ve özel uyarı örneği PNG'ye çevrilerek kontrol edildi; örnekler tek sayfadır. Uzun içerik sayfalanır. Örneklerde planlama notu demo verisidir; kaynak Mikro iş emri notları değiştirilmedi.

## Planlama notu

Talep oluşturma ve planlanan iş emri önizlemesinde manuel alan vardır. Not talepte `utl_aciklama`, iş emrinde `is_Aciklama` alanına yazılır ve PDF'de Bağlı sipariş satırından hemen sonra PLANLAMA NOTU: başlığıyla gösterilir. Her iki Mikro alanı da nvarchar(40); kullanıcıya 40 karakter sınırı gösterilir. Sessiz kırpma yapılmaz. Planlama notu, SIPARISLER evrak açıklamalarıyla karıştırılmaz.

## Otomatik depo

Kullanıcının talebiyle depo seçicisi kaldırıldı. Yeni talepte öncelik geçerli URUNLER.uru_ongorulendepo; yoksa aynı ürünün son iş emrindeki geçerli çıktı deposudur. Kaynak belirlenemiyorsa rastgele depo seçilmez, açıklayıcı hata gösterilir. İstemciden eski depo numarası gönderilse bile yeni önizlemede sunucu otomatik depoyu belirler. Onayda depo tekrar doğrulanır; değişmişse yeni önizleme gerekir. Eski talep ve iş emirlerinin depo numaraları korunur. Planlanan iş emri mevcut talebin kayıtlı çıktı deposunu devralır; tüketim depoları mevcut kaynak eşlemesinden gelir.

Sipariş notu kaynağı EVRAK_ACIKLAMALARI.egk_evracik1…10 olarak doğrulandı. Son kaynak kontrolünde 207 üretim siparişi satırından birinin bağlı evrakında dolu açıklama vardı; diğer satırlara örnek not eklenmedi.
