# Satın alma ihtiyaçları ekranı kapatıldı

Üretim Planlama içindeki Satın alma ihtiyaçları sekmesi ve tablo render dalı kaldırıldı. Daha önce planning.tab=raw olarak kaydedilmiş görünüm Sipariş planlamaya yönlenir; o ekrandan kalan arama ve sipariş seçimi temizlenir. Sipariş planlama ve Blank Üretim Planlama sekmeleri devam eder.

Bu değişiklik yalnız ekrana aittir. İthal ürünlerin satın alma ihtiyacının ve reçetelerdeki hammadde ihtiyacının hesaplanması, ortak stok dağılımı ve ilgili Mikro verileri değiştirilmedi. Veri silinmedi, Mikro'ya yazılmadı. GitHub'a gönderilmedi.

Test: `node scripts/test-purchase-screen-disabled.mjs`, web derlemesi.
