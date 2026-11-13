# Sipariş tablosunda sütun filtreleri

12.11.2026

Siparişten üretim planlama tablosunun altı başlığına açılır filtre eklendi. Üstteki ayrı arama/tarih/durum/aşama alanları kaldırıldı. Özet sayaçları, filtrelenen satır sayısı ve tüm filtreleri temizleme düğmesi korunuyor.

- Sipariş / Termin: sipariş numaralarında arama ve çoklu seçim, sipariş ve termin tarih aralıkları, termini geçenler.
- Müşteri / Ürün: üretim/sipariş kodu veya ürün adıyla mevcut kapsamlı arama; müşteri listesinde arama ve çoklu seçim.
- Kalan: çoklu adet seçimi ve en az/en çok aralığı.
- Mamul, Yarı mamul, Blank: her aşamanın durumları ayrı ayrı çoklu seçilebilir.
- Her sütunda artan/azalan sıralama ve sütuna özel temizleme vardır. Etkin filtreler başlıkta renkli gösterilir.
- Aynı sütunun seçimleri OR, farklı sütunlar AND uygulanır. Filtreler 20 satırlık sayfalama öncesinde tüm siparişlere uygulanır. İhtiyaç hesapları ve stok dağıtımı her zaman tüm kaynak siparişler üzerinden yürür; sıralama yalnız görüntüyü değiştirir.
- Filtreler ve sıralama mevcut kullanıcıya özgü oturum görünüm kaydında saklanır. Yenilemede korunur. Filtre/sıra değişince ilk sayfaya dönülür.
- Açılır menü portal ile tablo kaydırma kutusunun dışında gösterilir; yüksekliği ekranın altında kalacak şekilde sınırlandırılır. Escape ve dışarı tıklama menüyü kapatır.

Doğrulama: web TypeScript/Vite derlemesi başarılı. `scripts/test-order-column-filters.mjs`: tüm sütunlar, çoklu seçim, birleşik koşullar, boş/tam seçim, miktar sınırları ve sayfalama öncesi filtreleme başarılı. Tarayıcıda görsel doğrulama yapılmadı.
