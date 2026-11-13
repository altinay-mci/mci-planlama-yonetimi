# Mamul iş emrinde yarı mamul stok engeli

Mamul için girilen miktar asıl reçete katsayısıyla çarpılarak yarı mamul ihtiyacı bulunur. Aynı malzemenin birden çok satırı toplanır. Kullanılabilir miktar Mikro fiziksel stok toplamından diğer açık/planlanan iş emirlerinin henüz tüketmediği miktarlar düşülerek hesaplanır. Beklenen üretim girişleri stok sayılmaz.

Kontrol üretim talep önizleme/onayında, planlanan iş emri önizleme/onayında ve aktifleştirme önizleme/onayında sunucuda yapılır. SQL onayında mevcut seri hale getirilebilir transaction ve planlama kilidi altında tekrar okunur. Aktifleştirmede iş emrinin kendi rezervasyonu düşülmez. Yetersiz stok hata mesajında kod, gereken, kullanılabilir ve eksik adet gösterilir; yazma adımına geçilmez.

Hızlı adet girişinde fiziksel yarı mamul stoku bile yetmiyorsa uyarı anında görünür ve düğme kapanır. Diğer iş emirlerinin rezervasyonları güncel sunucu kontrolünde ayrıca değerlendirilir. Stok kaynağı henüz BiWMS değil, Mikro stok hareketleridir.

Doğrulama: test-production-stock-guard.mjs; tam derleme.
