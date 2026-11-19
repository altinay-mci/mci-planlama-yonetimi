# Belirsiz üretim talebinin doğrulanması

MCI 19 talebi 500 adet ST-BL-PM-M56-D376 için Mikro'da oluşmuştu. İstemci Genel depo (0) gönderirken Mikro kaydı Merkez depo (1) ile oluşturdu. Eski doğrulama birebir depo eşitliği istediğinden yerel onay belirsiz kaldı; iş akışı ilk aşamada durdu.

Doğrulama artık tekil işlem belge referansı üzerinden ürün, miktar, seri, tarih, teslim tarihi ve notu karşılaştırır. Yalnız gönderilen depo 0 ise Mikro'nun belirlediği pozitif depo, aktif DEPOLAR satırıyla doğrulanarak kabul edilir. Açıkça seçilmiş diğer depo numaralarındaki farklar reddedilir. Bulunamayan, birden fazla bulunan veya alanları uyuşmayan kayıt yeniden gönderilmez.

Belirsiz/gönderiliyor durumundaki onaylar salt okunur geri sorguyla kurtarılabilir. Başarısız iş akışının durum sorgusu mevcut talebi doğrulayıp iş emri aşamasına taşır. Tekrarlı durum sorguları birleştirilir. Kurtarma Mikro'ya yeni talep, iş emri veya fiş göndermez. Ayar sürümü eşleşmesi korunur. Windows geçici dosya kilitleri için yerel dosya değiştirme tekrarı kullanılır.

MCI 19, gerçek Mikro kaydıyla doğrulanarak yerel iş akışına yeniden bağlandı. Önceki yerel onay ve iş akışı dosyaları `.local/doc-review-20261118/request19-recovery-before` altında korundu. Mikro kaydı değiştirilmedi.

İkinci aşama önizlemesinde rota süre çarpanının API varsayılanı olan 0 kaldığı da görüldü. Yeni rota aktarımı çarpanı açıkça 1 gönderir. Yerel görsel sürelerin kullanıldığı iş emri hesabında kayıtlı 0 çarpanı 1'e dönüştürülür; kaynak Mikro rotası değiştirilmez, diğer çarpanlar bu dönüşümle örtülmez.

Sonraki engel: bu yeni ürünün geçmişte standart Mikro iş emri bulunmuyor. Mevcut uygulama depo ve muhasebe alanlarını aynı ürünün doğrulanmış iş emrinden alıyor. Uygun kaynak iş emri belirlenmeden başka üründen iş ayarları seçilmedi ve gerçek iş emri açılmadı.

Testler: `test-request-recovery.mjs`, `test-production-requests.mjs`, `test-production-workflow.mjs`, `test-visual-route-timing.mjs`, `test-mikro-transfer.mjs`. Kurtarma testi eşleşme, eksik/çift kayıt, alan uyuşmazlığı, Genel depo dönüşümü, tekil durum sorgusu ve hiçbir ERP gönderimi yapılmamasını kapsar.
