# Reçete/rota ekranında hazırlık ve işlem süreleri

8 Kasım 2026. Kullanıcı talebiyle ekran düzenlendi. Mikro veya uygulama veritabanında kayıt/şema değişikliği yapılmadı; süreler otomatik aktarılmadı.

Ürünler → Reçetelerini oluştur → **Reçete ve rota** penceresinde Blank, yarı mamul ve mamul kartları birlikte gösterilir. Rota aşamaları düğmelerle seçilir; ilk aşama Blank'tir. Aynı stok kartının kullanım bilgisi görünür; farklı kartlara otomatik yayılım yoktur.

Her operasyonun **hazırlık süresi** ve **işlem süresi · 1 adet** ayrı kutulardadır. Birim saniyedir. Hazırlık bir kez, işlem seçilen miktar kadar hesaplanır. Üstte planlanacak miktar, hazırlık toplamı, adet başı işlem toplamı, miktar için işlem toplamı ve hazırlık dahil plan toplamı gösterilir. Miktar yalnız yerel ekran hesabıdır; iş emri veya veri kaydı oluşturmaz. Yalnız seçili aşama kapsanır; hazırlık hariç Mikro SQL tahmini veya takvim/teslim tarihi hesabı olarak sunulmaz.

Blank aşamasında **CG** operasyonu yoksa, işlem süresi boşsa veya sıfırsa **Blank taşlama süresi eksik** uyarısı gösterilir. CG satırındaki işlem kutusu sarı işaretlenir. Toplam **eksik süreler hariç ara toplam** olarak sunulur; sıfır gerçek taşlama süresi olarak onaylanmaz. Pozitif değer girildiğinde uyarı kalkar. Kaydedilmiş sıfır değer otomatik değiştirilmez. Genel kayıt kontrolleri korunur; bu eksiklik bir taslak kaydetmeyi kendiliğinden yasaklamaz.

Mevcut yerel reçete bileşenleri ve alternatif grupları korunur. Yeni Mikro referansının tüm reçete/rotalarını içeri alma veya alternatif veri modelini dönüştürme bu ekran değişikliğinin kapsamında değildir. Yerel sürelerin Mikro referansı olduğu iddia edilmez. Kullanıcı gerçek kaydı ayrıca kaydetmedikçe süre alanı düzenleme ve miktar hesabı sunucuya yazmaz.

Doğrulama: üretim derlemesi, 22 frontend yardımcı testi ve salt okunur HTTP kontrolleri. M08 örnekleri: 50 mamul için 1500+50×50=4000 saniye; 600 yarı mamul için 20100+600×520=332100 saniye. Eksik CG ile 200 Blank hesabı 36200 saniye ara toplamdır; CG 15 sn/adet tanımlandığında 39200 saniye ve tamamlanmış durum oluşur. Boş/kesirli miktar, sayısal taşma, boş operasyon ve sıfır hazırlık durumları kontrol edildi. Tarayıcı üzerinden görsel doğrulama yapılmadı.
