# Tüm ürün aramalarında sipariş kodu

Mevcut ürün listesi sipariş kodu desteği korunur. Ürün şeması tam üretim veya sipariş koduna öncelik verir; yalnız ilgili reçete zinciri gösterilir. İş emri izleme Mikro sto_kisa_ismi alanını da arar. Sipariş planlama ve aksiyon panosunun mevcut kısa/sipariş kodu araması korunur. Rota kitaplığı, üretim kartları ve özel ürün yarı mamul/Blank seçiminde Product–ProductionLink ilişkilerinden sipariş kodunun ilgili kart kimlikleri çözülür. Mikro içeri aktarım kontrol raporu, ürün sipariş koduyla ilgili sorun satırlarını bulabilir. Yeni alan/migration/kod türetme yoktur.

Performans: üretim kartı başına korelasyonlu JSON araması kaldırıldı. Önce eşleşen ürünlerin bağlı kart kimlikleri tek sorguda bulunur; JSON kimlik listesi üzerinden sınırlı kart araması yapılır. Joker karakterler escape edilir; SQL değerleri bağlanır.

Üst komut alanı: Planlama ve iş emri izleme sayfalarında başlık, topbar, özetler ve filtrelerin dikey boşlukları azaltıldı. Eylemler ve arama filtreleri korunur. Sayfa başına 20 kayıt ve kaydırma belleği devam eder.

Görünüm: mevcut açık arka plan ve mevcut MCi vurgusu varsayılan kalır. Mavi, Petrol, Zümrüt, Orman, Mor, İndigo, Bordo, Gül, Arduvaz, Bronz olmak üzere on alternatif vurgu rengi eklenir. Renk yerel tarayıcıda saklanır; arka plan, uyarı ve başarı renklerinin anlamı değiştirilmez.

Testler: test-order-code-search.mjs yerel test veritabanında ürün, kart, rota, özel katalog aramalarını salt okunur doğruladı; örnek sipariş kodu 5669 12.000. test-planning-tree-search sipariş kodu zincirini doğruladı. test-appearance-palette 11 seçenek, geçersiz seçim dönüşü ve beyaz düğme yazısı kontrastını doğruladı. Tam derleme başarılı. Tarayıcı görsel kontrolü yapılmadı.
