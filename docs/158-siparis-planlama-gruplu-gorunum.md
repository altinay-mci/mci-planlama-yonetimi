# Sipariş planlamada gruplu görünüm

Referans görsele uygun olarak sipariş satırları evrak numarası (son /satır numarası çıkarılır), müşteri ve sipariş tarihiyle gruplandı. Gruplar açılıp kapanır, başlıkta stoktan hazır olma oranı ve kalem sayısı görünür. İlk grup başlangıçta açıktır; aç/kapat ve hazır sipariş filtresi kullanıcıya özel mevcut görünüm saklama mekanizmasında tutulur. Tüm grup başlıkları tek sayfadadır, sayfalama eklenmedi.

Stoktan hazır olma, yalnız ilgili sipariş satırına ayrılan mamul stoğu üzerinden hesaplanır; ürünün toplam stoğu her siparişte tekrar hazır sayılmaz. Birim/veri uyarısı olan satır tam hazır kabul edilmez. Özetler mevcut filtrelerde listelenen kalemleri kapsar. Yarı mamul üretimi, ürünün açık iş emirlerini; fason çıkışı, kayıtlı pozitif çıkış hareketi olan ürünleri sayar. Bunlar siparişe ayrılan miktar veya güncel fason bakiyesi olarak gösterilmez.

Mevcut kişisel sütun görünürlük/genişlik ayarları, sütun filtreleri, üretim filtresi, satır içi üretim detayları ve iş emri açma yolları korundu. Grup Yenile düğmesi tüm stok/sipariş kopyasını yeniler; sadece o gruba özel okuma yapıldığı izlenimi verilmez. Veri hesaplama ve Mikro yazma kuralları değiştirilmedi.

Testler: `test-order-groups.mjs`, `test-order-workbench.mjs`, `test-procurement-ui.mjs`, web derlemesi. GitHub'a gönderilmedi.

## Alt tablo ve tipografi

Varsayılan alt tablo sekiz sütundan oluşur: Ürün / üretim detayı, Kalan, Stoktan karşılanabilir, Yarı mamul stok, Yarı mamul üretimi, Fason çıkışları, Planlama bekleyen, Termin. Ürün kısa kodu önde, üretim kodu yanında, açıklama alt satırdadır. Mamul stok hücresi siparişe ayrılan pay / fiziksel toplam stok değerlerini ayırır; bilinmeyen stok sıfır yerine çizgiyle gösterilir. Yarı mamul üretimi aynı iş emrini tekrar saymaz. Fason hücreleri kayıtlı çıkış miktarı/birim, iş emri ve hareket tarihini gösterir; ayrıntıdan mevcut iş emri görünümü açılır. Yeni üç sütunda Var/Yok filtresi bulunur. Eski sipariş, tarih, müşteri ve blank sütunları sütun menüsünden açılabilir.

Kayıtlı altı/dokuz sütunlu tercihler yeni alanlara yükseltilir; kişisel genişlikler ve özelleştirilmiş gizlemeler korunur. Eski tüm sütunları gösteren varsayılan düzen yeni sekiz sütunlu düzene taşınır. Kullanıcı tercihleri sunucuda mevcut sahip/revizyon kontrolüyle saklanır.

Tipografi sipariş planlama alanına özel Arial/Segoe UI sans ailesiyle düzenlendi: sayfa başlığı 30 px, müşteri başlığı 16 px kalın, sipariş rozeti ve kısa kod 17 px kalın, tablo verileri 16 px, açıklama ve yardımcı bilgiler 14 px. Referans görseldeki hiyerarşi, renkler ve satır aralıkları esas alındı; büyük yazı tercihi desteklenir. Başka modüllerin yazı tipleri değiştirilmedi.

Doğrulama: 61 çekirdek testi, kişisel sütun tercihi/migrasyon testi, gruplama ve stok payı testi, gerçek önbellekle tablo render testi, ithal ürün arayüz testi, API ve web derlemeleri geçti. Yerel API yeni sütun sözleşmesi için yeniden başlatıldı ve sağlık yanıtı doğrulandı. Mikro'ya veri yazılmadı, GitHub'a gönderilmedi.
