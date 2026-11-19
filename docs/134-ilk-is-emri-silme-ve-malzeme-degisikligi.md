# İlk iş emri, silme ve malzeme değişikliği

- Planlanan iş emri artık aynı ürünün geçmiş iş emrine veya geçmiş talep eşlemesine ihtiyaç duymaz. Standart Mikro kayıtları açık alan yapısıyla hazırlanır; değişen tablo şeması mevcut ekleme kontrolünde reddedilir.
- Muhasebe hesapları ürünün seçili iş emri muhasebe grubundan gelir. Grup seçilmemişse talebin firma/yılına ait üretim parametreleri kullanılır. Mevcut tanımda boş olan hesaplar boş kalır; başka ürünün hesapları tahmin edilmez.
- Çıktı deposu mevcut talep fişinden, tüketim depoları güncel reçete satırlarından gelir. Görsel rota süreleri ve merkez seçimleri korunur.
- MCI 19 / 500 adet için önizleme ve gerçek SQL ekleme denemesi işlem içinde doğrulandı ve geri alındı. Talep fişi değiştirilmedi, yinelenmedi; kalıcı iş emri açılmadı.
- Güncelleme uygulamada devreye alındıktan sonra yapılan son salt okunur kontrolde mevcut MCI 19 talebinin 500 adedinin **MCI0000019 0001** numaralı aktif iş emrine bağlandığı ve yerel akışın başarıyla tamamlandığı doğrulandı. Bu nedenle tekrar test çalıştırılırken mevcut iş emri korunur, deneme için sanal talep kimliği ve geri alınan SQL işlemi kullanılır.
- İş emri detayındaki **İş emrini sil** seçeneği hareket, kilit, rezervasyon, operasyon gerçekleşmesi, alt iş emri ve belge bağlantılarını kontrol eder. İşlem görmemiş planlanan/aktif kayıtlar iptal işaretiyle listeden kaldırılır; kayıtların denetim izi korunur. Bağlı üretim talebinin yalnız silinen işe ayrılmış planlanan miktarı serbest bırakılır. Ana reçete/rota ve stok hareketleri değişmez. İşlem seri işlem yalıtımı, önizleme parmak izi, yedek ve sonuç doğrulamasıyla yürütülür.
- Silinmiş bir iş emrinin talebi tekrar planlanırsa eski iş emri numarası yeniden kullanılmaz.
- Malzeme planında tüm tüketilen satırlarda **Tüketilen ürünü değiştir** seçeneği görünür. Hammadde, yarı mamul ve mamul stokları seçilebilir. Stok birimleri eşleşmeli; üretim/tüketim başlamamış olmalıdır. Ana reçete değişmez.
- Satış siparişleri seçilen **Müşteri grupları** görünümünde müşteri koduna göre gruplanır. Tam unvan grup başlığında, müşteri kodu satırda gösterilir. Filtreleme, sütun genişlikleri/gizleme ve kullanıcıya özel görünüm kayıtları korunur; sayfalama eklenmez.

Kontroller: `test-first-production-job.mjs --live`, `test-work-order-delete.mjs --live` (ikisi de geri alınan SQL işlemleri), malzeme düzenleme ve satış tablosu testleri, API/web TypeScript ve Vite derlemesi. GitHub’a gönderim yapılmadı.
