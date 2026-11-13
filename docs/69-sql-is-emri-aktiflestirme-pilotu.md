# SQL iş emri aktifleştirme pilotu

11.11.2026. Talep ekranında 3 · Aktif iş emri sekmesi açıldı. Talebe bağlı planlanan satırdan Aktifleştirmeyi önizle ve ayrı Planlama onayı kullanılır. Kapsam yalnız önceki SQL pilotunun MCI 1/MCI 2 iş emirleridir; genel Mikro aktifleştirme menüsünün tüm seçenekleri uygulanmış değildir.

Test veritabanındaki aktif, talebe bağlı iş emirlerinde durum 1 ve aktifleştirme tarihi doğrulandı. ISEMIRLERI üzerindeki tetikleyici incelemesinde tetikleyici bulunmadı. Pilot, iş emri durumunu 0'dan 1'e geçirir; aktifleştirme tarihi SQL sunucusunun o günkü tarihi, güncelleme zamanı GETDATE() olur. Reçete/rota üretim miktarları ve tarihler korunur. Stok/operasyon tamamlama fişi oluşturulmaz.

Önizleme başlık, talep, malzeme ve rota kayıtlarının parmak izini tutar. Gönderimde rol, hedef test veritabanı, onay türü, süre, kaynak değişikliği, kilitler, mevcut gerçekleşmeler ve kayıt bağlantıları doğrulanır. SERIALIZABLE transaction ve uygulama kilidi kullanılır. Zaten aktif kayıt ikinci kez değiştirilmez. Değişen alanlar dışındaki başlık ve tüm malzeme/rota kayıtlarının aynı kaldığı commit öncesinde kontrol edilir. Hata durumunda geri alınır. Önceki kayıtlar Git dışındaki audit dosyasına kaydedilir.

MCI0000002 0001, 50 adet üzerinde gerçek SQL aktifleştirme ve doğrulama yapılıp rollback edildi. Yapay hata sonrası da planlanan durum 0 ve eski aktifleştirme tarihi korundu. Yanlış rol ve yanlış tür onayı reddedildi. API/web derlemeleri başarılı; API yeniden başlatıldı, çalışan HTTP activate-preview endpointi doğrulandı. Tarayıcı görsel kontrolü yapılmadı. Kalıcı aktifleştirme yapılmadı; kullanıcı onay düğmesini kullanabilir.

Test: scripts/test-request-job-activation.mjs. Yalnız MCI 2 planlanan durumda ve gerçekleşmesi yokken çalıştırılır.

Eksik iş merkezleri kaynakta boş olduğundan önizlemede açıkça belirtilir. Bunların doldurulması ayrı Planlama düzenlemesidir.
