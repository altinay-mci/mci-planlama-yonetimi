# Hareket kaydı bulunan iş emrinde plan düzenleme

Adet/operasyon ekranının açılışında yanlışlıkla iş emri silme koşulları kullanılıyordu. Özellikle `001470 012` iş emrinin 10 adet yarı mamul fason çıkışı, operasyonlar henüz başlamamış olmasına rağmen ekranı engelliyordu.

Plan düzenlemenin okuma ve uygunluk kontrolleri silmeden ayrıldı. Stok veya üretim hareketleri ekranın açılmasını engellemez. Mevcut hareketler ve sipariş bağlantıları korunur. Depodan çıkan/iade edilen, rezerve edilen ve siparişe ayrılan miktarlar adet alt sınırını belirler. Artışta önceden depodan çıkmış girdi yeniden stoktan istenmez; henüz karşılanmayan girdi kontrol edilir.

İşlem görmüş operasyonlar merkez, süre, gerçekleşen değer ve aşama kimlikleriyle korunur; kaldırılamazlar. Böyle operasyonlar varsa toplam adet bu ekranda kilitlenir; bekleyen operasyonlar düzenlenebilir. Yeni operasyonlar mevcut aşama/satır kimliklerini değiştirmeden eklenir. Operasyon zinciri ve malzeme planının aşama bağlantıları güncellenir. Üretim ve stok hareketlerine yazılmaz; işlem sonunda bu kayıtların değişmediği ayrıca doğrulanır.

Malzeme durum plan miktarları, eski/yeni plan arasındaki farkla tekil ilgili satıra uygulanır. Aynı stok için birden fazla durum satırı bulunduğunda tüm satırlara körlemesine oran uygulanmaz; belirsiz dağılımda adet değişikliği reddedilir.

Kontroller: `test-plan-edit-with-history.mjs --live`, `test-work-order-plan-change.mjs --live`, silme regresyonu, API/web TypeScript ve Vite derlemesi. Canlı testlerde değişiklikler SQL işlemi içinde doğrulanıp geri alınır. Bildirilen iş emrinin gerçek kayıtları korunur. GitHub’a gönderim yapılmaz.
