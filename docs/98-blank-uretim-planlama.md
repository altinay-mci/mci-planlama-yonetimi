# Blank üretim planlama — 12.11.2026

## Son kapsam

İlk minimum stok kapsamına kullanıcının sonraki talebiyle aktif sipariş ihtiyaçları da eklendi. Ekran, Siparişten üretim planlama içindeki Ürün şeması yanında ayrı sekmedir. Sol menüde ayrı giriş kaldırıldı; eski oturum sayfası bağlantısı uyum için korunur.

- Tüm Blank kartları; asıl reçete, eldeki Mikro stok toplamı, açık Blank iş emirlerinden kalan beklenen miktar, üst üretimlerden doğan Blank ihtiyacı.
- Minimum stok: yerel `blankMinimumStocks` varsa o; yoksa Mikro stok kartı minimum seviyesi (`sourceMinimum`). Yerel minimum kaydı Mikro kartını güncellemez.
- Net üretim ihtiyacı = max(0, üst üretim ihtiyacı + minimum stok − stok − beklenen giriş). Minimum iş emri miktarından ayrı bir stok tamamlama hesabıdır.
- Üst üretim ihtiyacı mevcut ortak ihtiyaç motorundan gelir; yalnız eksik mamul/yarı mamul üretimi ile açık iş emirlerinin tüketilmemiş malzemeleri dikkate alınır. Sipariş tümden bir kez daha eklenmez.
- Talep onayında aynı formül sunucuda yeniden hesaplanır. Yalnız minimum stok tamamlama ihtiyacı bulunan, sipariş satırı olmayan Blank de desteklenir.
- HSS-E/HSS-E-PM, Düz/Helis, DIN371/374/376/5156 filtreleri. DIN bulunamayan eski koda norm atanmaz. Kanal seçicisinde yalnız Düz ve Helis, ayrıca filtresiz Tümü bulunur.
- Hammaddeden üretilebilir adet = asıl reçetedeki her birlikte tüketilen malzeme için floor(stok / adet başına tüketim) değerlerinin en küçüğü. Aynı stok kodunun reçete satırları önce toplanır. Eksik/geçersiz reçetede sayı uydurulmaz. Alternatif reçeteler bu kapasiteye eklenmez. Ortak hammaddeli Blank kapasiteleri bağımsızdır; birlikte toplanamaz.
- İhtiyaç adedine/sipariş satırı sayısına tıklanınca kaynak sipariş/müşteri/mamul/termin/kalan sipariş/Blank ihtiyacı açılır. Siparişle ilişkilendirilmeyen açık iş emri ihtiyacı kaynak iş emri olarak ayrıca görünür.
- Miktar girilerek mevcut talep → planlanan → aktif akışı kullanılır. Blank için hammadde stoğu yetersiz diye iş emri açma engeli eklenmez.

## Kontroller

Paylaşılan stok planı fonksiyonu arayüz ve talep sunucusunda ortaktır. `test-blank-planning.mjs` ve `test-production-request-need.mjs` minimum, beklenen giriş, reçete katsayısı, ortak hammadde, kod sınıfları ve siparişsiz minimum tamamlama durumlarını doğrular. 25 satır sayfalama vardır.

Ürün şemasındaki kısmi kod araması, birden fazla Blank eşleşse de tüm eşleşen zincirleri gösterir. Tam eşleşmede tek zincir korunur. Üç sütun da 80 satırla başlar; daha fazlası düğmeyle yüklenir.
