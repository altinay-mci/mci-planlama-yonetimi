# Açık bağlantılar ve tekrar aktifleştirme

13.11.2026

Ürün iş emri formundaki bağlantı listesinde yalnız açık üretim talepleri, planlanan ve aktif iş emirleri görünür. Kapalı iş emirleri ve iş emri bulunmayan kapalı talepler arama/durum sayaçlarından da çıkarılır. Bağlantı listesi; kompakt satırlar, arama, durum filtreleri, rozetler ve PDF form seçimleriyle yeniden düzenlendi. Kapalı kayıtlar Mikro'dan silinmez. Backend context kayıtları iş akışı doğrulaması için korunur; görünümde filtrelenir.

İş Emri İzleme'de Kapalı filtresinde seçilen kapalı iş emri için “Tekrar aktif et” bulunur. Önce güncel kayıt kontrolü, ardından Planlama onayı gerekir. Miktar sorulmaz. Aktifleştirme yalnız `ISEMIRLERI` durumunu 2 → 1, kapanış tarihini boş Mikro tarihine ve güncelleme tarihini güncel zamana çevirir. İlk aktivasyon tarihi ve üretim/fiş miktarları korunur. Tamamlanan operasyonlar sıfırlanmaz. Başarılı işlemden sonra Aktif filtresine geçilir.

İşlem yalnız SBACNC_TEST SQL hedefinde kullanılabilir; rol, hedef/sürüm, kilit/gizli kayıt, kapalı durum ve 10 dakikalık onay kontrol edilir. Serializable transaction içinde güncel kaynak hash'i tekrar doğrulanır. Diğer başlık alanları ile malzeme, rota, operasyon fişi ve stok hareketleri önce/sonra karşılaştırılır; beklenmeyen farkta rollback uygulanır. Çevrimdışında tekrar aktifleştirme yapılmaz.

API ve web derlemeleri geçti. `test-reopen-job.mjs` gerçek kapalı test emrini transaction içinde aktifleştirip geri aldı; kayıt ve tüm bağlı veriler aynı kaldı. Ar-Ge ve açık iş emri reddi kontrol edildi. Hiçbir kapalı iş emri test amacıyla kalıcı olarak açılmadı. `test-order-workbench.mjs` açık/planlanan kayıtların görünmesi, kapalı iş emri/talebin gizlenmesi ve PDF işlem alanını React sunucu renderinde doğruladı.
