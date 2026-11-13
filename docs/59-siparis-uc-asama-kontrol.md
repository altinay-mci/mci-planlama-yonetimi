# Sipariş izleme: üç aşamanın birlikte kontrolü

Sipariş satırında Mamul, Yarı mamul ve Blank kontrol sütunları birlikte gösterilir. Her sütun siparişe bağlı ihtiyaç, WMS miktarı, beklenen giriş payı, net ihtiyaç, minimum iş emri adedi ve üretim önerisi payını içerir. Ürün için tüm siparişlerin toplam plan miktarı ayrıca gösterilir. Beklenen giriş düğmesi ilgili ürünün bu siparişe ayrılan iş emirlerini ve operasyon ilerlemesini açar.

Alt ihtiyaçlar üst aşamanın önerilen üretim miktarından hesaplanır. Mevcut yarı mamul stokuyla karşılanan miktar tekrar Blank ihtiyacı oluşturmaz. Eksik verili zincirler açık uyarıyla gösterilir.

Doğrulama: web TypeScript/üretim derlemesi ve mevcut ihtiyaç hesaplama testleri başarılı.

Açık konu: minimum iş emri miktarı ile korunacak minimum Blank stok seviyesi farklı kurallardır. Mevcut hesap minimum iş emri miktarını uygular; bağımsız emniyet stoğuna tamamlama kuralı kullanıcıya sorulmuştur, henüz uygulanmamıştır.
