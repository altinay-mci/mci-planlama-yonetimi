# Word talepleri ve üretim planlama düzenlemeleri

Kaynak: kullanıcının MCİ YAZILIM.docx belgesi ve içindeki içerik tablosu. Örnek tasarım görsellerindeki sayfalama ve örnek rakamlar iş kuralı olarak alınmadı. GitHub gönderimi yapılmadı.

## İhtiyaç ve aksiyon hesapları

Üretim gerçekleşmeleri hem iç üretim (sth_cins=7) hem fason üretim (sth_cins=8) hareketlerinden, giriş ve tüketim yönleri ayrı tutularak okunur. Fasona çıkmış yarı mamulün tüketimi tekrar ihtiyaç üretemez; fason girişleri de açık beklenen girişe ikinci kez eklenemez. Stok kontrolündeki iş emri rezervasyonları aynı hareket türlerini kullanır.

productionNeed tamamlanmamış toplam üretim ihtiyacıdır: talep eksi ayrılan stok ve varsa korunacak stok tamamlama ihtiyacı. net ise açık iş emirleri/beklenen girişler düşüldükten sonra yeni iş emri gerektiren miktardır. Açık iş emri üretim ihtiyacını sıfırlamaz. Öneriler net üzerinden kalır. Doğrudan sipariş bağlantıları beklenen giriş dağılımında korunur. Üst aşama stokla karşılansa dahi alt aşamaya açıkça girilen üretim miktarı onun alt malzeme ihtiyaçlarına yansır.

Güncel Mikro test verisiyle M08 DIN 376 için 2500 adet fason tüketimi okundu; tekrar yarı mamul/blank önerisi ortadan kalktı. M04 DIN 376 için güncel açık sipariş ve stok farkı nedeniyle kalan 1320 adet ihtiyacı keyfî olarak kaldırılmadı. Yalnız kapalı eski üretimler gelecekte beklenen giriş sayılamaz.

## Sipariş planlama

Tüm filtrelenmiş siparişler tek kaydırılan listede gösterilir. Sipariş tarihi, termin tarihi, sipariş/satır, müşteri, ürün, kalan sipariş, mamul, yarı mamul ve blank kolonları ayrıdır. Kolon başlıklarında filtre ve sıralama; aşamalarda kod ve durum filtresi bulunur. Ürün kodu, açıklaması, kısa kod ve tam müşteri adı gösterilir. Toplanan miktar BiWMS kaynağı bağlanmadığından bilinmiyor olarak gösterilir, sıfır uydurulmaz.

Sipariş satırı altında açılan üç aşama stok, satır ihtiyacı, toplam ihtiyaç, yeni iş emri ihtiyacı, açık iş emirleri ve miktar girişlerini içerir. İş emri bağlantıları operasyon detayını açar. Doğrudan siparişe bağlı iş emirleri yeşildir. Eski altı kolonlu kullanıcı tercihleri, genişlik ve gizleme tercihleri korunarak dokuz kolona yükseltilir; çevrimdışı tarayıcı kopyası da desteklenir.

## İş emri akışı

Aynı ürünün yerel görsel rotası sürelerin kaynağıdır. Güncel reçete malzemeleri ve miktarları kullanılır. Aynı ürünün Mikro kaynak kayıtlarından yalnız depo/muhasebe ve tablo şeması gibi iş alanları alınır; eski reçete ve operasyon dizisinin birebir eşleşmesi şartı kaldırıldı. Başka üründen kaynak kopyalanmaz.

Tek merkeze bağlı grup çözülebilir; birden fazla merkezde aynı ürünün doğrulanmış ve hâlâ üye olan merkezi korunabilir. Diğer gruplarda keyfî makine seçilmez, merkez ataması planlamaya bırakılır. Boş merkez kaynakları da desteklenir. Hazırlık ve adet başına süreler güncel görsel kayıttan hesaplanır.

Durum sorgusu geçici hata verdiğinde tarayıcı izlemeyi bırakmaz. Kullanıcı işlem sürerken ekranı kapatıp geri dönebilir. Sunucu yeniden başladığında kesilen işlem mevcut talep üzerinden sürdürülebilir; talep/iş emri/aktifleştirme aşamaları tekrar kayıt yaratmadan kontrol edilir.

## Tanımlar ve ürün şeması

Operasyon birimi adları Mikro ortak birim tanımlarından alınır. Sorumluluk merkezi kodu ve davranış seçenekleri operasyon kartında gizlenir; mevcut saklanan alanlar silinmez/sıfırlanmaz. Tanımlar sayfası operasyon, iş merkezi, iş merkezi grubu, makine ve makine grubu kartlarını Mikro test firmasından yeniler. Yerel yeni veya aktarılmamış düzenlemeler korunur. Ürün şemasındaki üç gereksiz özet kartı kaldırılır.

## Doğrulama

Core 30 test; API/web TypeScript; belge talepleri için regresyon testi; gerçekleşme/rezervasyon, görünüm tercihleri, tablo, silme, rota, iş akışı ve yanıt doğrulama testleri.

HL-BL-HSS-M14 / MCI 17 üzerinde güncel reçete ve görsel K/HT/CG süreleriyle SQL iş emri oluşturma doğrulandı ve transaction rollback yapıldı. Kalıcı iş emri veya talep değişikliği yapılmadı. Fason hareketleri ve tanımlar için canlı test kaynağı salt okunur sorgularla doğrulandı. Yerel katalog ve hesap önbellekleri yenilenir.
