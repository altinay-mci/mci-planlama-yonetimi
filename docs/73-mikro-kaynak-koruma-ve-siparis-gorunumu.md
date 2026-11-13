# Mevcut Mikro kayıtlarını koruma ve sipariş görünümü

12 Kasım 2026

## Veri koruma

- Algoritma aktifleştirme yalnız Scheme kayıtlarına dokunur. Ürünler kayıtlı schemeId/sürümünü kullanır.
- automaticStockFields Mikro’dan içeri alınmış ürünlerde, featuresEdited geçmişte işaretlenmiş olsa bile aile/ana grup alanlarını algoritmadan yeniden türetmez. Kaydedilmiş alanlar korunur.
- Mikro aktarım modelinde ithal ürünün kaynak stok bilgisi zorunludur. Eksik kaynakla yeni kart oluşturulmaz.
- İthal ürünün Türkçe/İngilizce stok adları yalnız manualNames işaretiyle gönderilir. Otomatik üretilmiş ad kaynak adının üzerine yazılmaz.
- Kaynağa göre değişmeyen stok alanları ve kullanıcı alanları gönderilmez. Tanımsız alanlar kaynak stok farkına eklenmez.
- İthal mamul/Blank/yarı mamul ürün tanıtım kartı, kullanıcı tanıtımı kaydetmeden varsayılan değerlerle gönderilmez. revision > 0 kayıtları kaynak alanlarıyla karşılaştırılarak hazırlanır.
- Reçete/rota değişmemiş ithal kayıtların korunması mevcut sürüm kontrolleriyle devam eder. Mevcut test firma hedefi değiştirilmedi; canlı entegrasyon açılmadı.

## Görsel düzen

Sipariş izleme satırlarının dikey boşluğu azaltıldı. Kodlar ve adetler daha belirgin, durum metinleri daha küçük ve dengeli hale getirildi. Alt açıklamalarda tema renkleri ve tutarlı satır aralığı kullanıldı. İncele/Planla düğmesi inceltildi. Hesaplama davranışı bu görsel değişiklikle değiştirilmedi.

## Doğrulama

pnpm build ve test-mikro-transfer.mjs geçti. Testler sahte Mikro istemcisiyle çalışır, gerçek Mikro’ya yazmaz. Yeni kontroller: geçmiş özellik düzenleme işareti bulunmasına rağmen ithal kaydın ad/alanlarının otomatik gönderilmemesi, düzenlenmemiş ürün tanıtımının gönderilmemesi ve elle ad düzenlemede yalnız sto_isim farkının çıkması. Mevcut rol, hedef veritabanı, eşzamanlı değişiklik ve tekrar aktarım kontrolleri de geçti. Tarayıcı görsel doğrulaması yapılmadı.
