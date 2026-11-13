# Sayfa yenilemede çalışma konumunun korunması

Ana ekran, izin verilen rol, ürün detayı, sipariş planlama alt sekmesi, arama/tarih/durum filtreleri, seçilen sipariş detayı, ürün şemasında Blank/yarı mamul seçimi ve hızlı iş emri adetleri aynı tarayıcı sekmesinin sessionStorage alanında kullanıcı bazında saklanır.

Sipariş ekranı veri yükledikten sonra pencere ve liste kaydırma konumlarını geri yükler. İşlem önizlemeleri ve onaylar saklanmaz veya yeniden gönderilmez. Yenileme Mikro'da kayıt oluşturmaz. Bozuk/engellenmiş tarayıcı depolamasında varsayılan görünüm açılır.

Kontroller: test-view-state.mjs ve web derlemesi başarılı. Tarayıcı üzerinden görsel doğrulama yapılmadı.
