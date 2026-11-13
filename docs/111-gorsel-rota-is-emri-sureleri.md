# İş emri süre kaynağı

13.11.2026

İş emri planlamasında kaydedilmiş yerel görsel rotanın hazırlık ve adet başına işlem süreleri kullanılır. Kaynak Mikro rotasıyla operasyon sırası eşleşmelidir. Kaydedilmemiş taslak kullanılmaz. Hazırlık bir kez, işlem süresi miktarla çarpılarak hesaplanır; sıfır değer korunur.

Aynı ürünün mevcut Mikro iş emri örneği makine/iş merkezi yerleşimi ve diğer SQL alanları için kullanılmaya devam eder. Yeni tanımların Mikro karşılığı otomatik oluşturulmaz.

MCI 14: 500 adet, K/HT/CG toplamları 98200 / 43600 / 0 saniye. Test veritabanında oluşturma ve doğrulama transaction içinde yapılıp geri alındı; kalıcı iş emri açılmadı. Kaynak reçete ve rota değiştirilmedi.

Kontrol: test-visual-route-timing.mjs, test-production-workflow.mjs, test-production-stock-guard.mjs.
