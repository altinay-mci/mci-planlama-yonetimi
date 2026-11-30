# İthal sipariş uyarısı ve özet filtresi

Eski planlama kopyası (27.11.2026 21:36) Mikro üretici tipi bilgisi okunmadan oluşturulmuştu. API yeniden başlasa da bu kopya yükleniyor, örnek `181684334276304` ürünü ithal sayılmıyordu. Ayrıca satırdaki uyarı koşulu yarı mamul bağlantısı henüz olmayan ithal mamulü kapsamıyordu.

Eski kopya yüklenirken eksik tedarik metadatası Mikro'dan salt okunur sorguyla tamamlanır ve sürümlenir. Stok okuma tarihi değiştirilmez; üretici tipi kontrolünün tarihi ayrıca tutulur. Bağlantı hatasında stok kopyası korunur, açık uyarı gösterilir; en erken 30 saniye sonra yeniden denenir. Güncel stok, miktar veya tüketim bağlantısı varsayılmaz. Örnek ürün 21:47 tarihinde gerçek kaynaktan ithal olarak tanındı.

İthal mamul açığı varsa ve yarı mamul bağlantısı yoksa veya bağlı ithal yarı mamullerde net açık varsa hem satırda hem ayrıntıda `İTHAL SİPARİŞ GİRİLMESİ GEREKİYOR` gösterilir. Bağlantı eksikliği ayrıca açıklanır. Mamul kaplama iş emri akışı korunur; ithal yarı mamulde üretim iş emri açılmaz.

Özetlere **İthal sipariş bekleyenler** kartı eklendi. Sayı, ilgili müşteri sipariş satırlarının sayısıdır. Tıklanınca eski arama, sütun ve miktar filtreleri temizlenir; stoktan hazır filtresi kapatılır. Aynı ortak hesap hem uyarı hem filtre için kullanılır. Yarı mamul stoku veya girilmiş satın alma siparişleri ihtiyacı karşılıyorsa ithal sipariş bekleyen listesine eklenmez; yalnız kaplama beklemek bu filtreye girmez. Genel üretim/kontrol filtreleri korunur.

Testler: eski metadata yükseltme ve çevrimdışı koruma, bağlantısız ithal mamul uyarısı, yarı mamul stok/satın alma karşılaması ve ithal filtre senaryoları, web derlemesi. GitHub'a gönderilmedi.
