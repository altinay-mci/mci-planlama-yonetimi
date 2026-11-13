# İş emri izleme — tamamlama fişleri

12.11.2026

İş Emri İzleme ekranında seçili iş emrinin Operasyonlar / Fişler tablosundaki son sütun, “Durum / Tamamlama fişleri” olarak düzenlendi. Operasyon durumu belirgin gösterilir; “N tamamlama fişi satırı” düğmesi ok simgesiyle açılıp kapanır. Açılan detay, dar durum sütunu yerine operasyon tablosunun tüm genişliğini kullanır.

Ortak ReceiptList bileşeni fiş/satır numarası, aşama, operasyon, tamamlanan/bozuk miktarlar, başlangıç/bitiş zamanı, iş merkezi, personel ve firma/şube bilgilerini gösterir. Rota ile eşleşmeyen fişler de ayrı açılır bölümde incelenebilir. Fişler yalnız seçilen iş emri için mevcut API'den okunur; yeni veri yazılmaz.

Doğrulama: web TypeScript/Vite derlemesi ve mevcut salt okunur `test-work-order-monitor.mjs` kontrolleri başarılı. Tarayıcıda görsel doğrulama yapılmadı.
