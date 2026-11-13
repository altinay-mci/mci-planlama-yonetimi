# Beklenen giriş payı detay penceresi

11 Kasım 2026

Sipariş İzleme'de sıfırdan büyük **Beklenen giriş payı** miktarı tıklanabilir. Pencerede yalnız o siparişe miktar ayrılan iş emirleri, açık/fason türü, siparişe ayrılan miktar, hesaplamadaki toplam beklenen miktar ve termin gösterilir. Planlanan iş emirleri de paya dahil olmuşsa görünür.

Hesaplama her kaynak iş emrinin kalan miktarını siparişler arasında tüketerek dağıtır. Aynı kaynak miktarı iki siparişe tekrar ayrılmaz. Kaynak paylarının toplamı sütundaki beklenen giriş payına eşittir.

İş emrinin operasyon durumu güncel API okumasından gelir. Devam eden operasyonlar veya bekleyen ilk aşama özetlenir; Operasyonlar / Fişler düğmesi seçilen iş emrinin aşamalarını, iş merkezi/makinesini ve tamamlama fişlerini gösterir. Kapanmış veya artık eşleşmeyen iş emri açıkça belirtilir. Pay hesaplama zamanı ile güncel operasyon okuma zamanı ayrı gösterilir.

**WMS miktarı** başlığı kullanıcı talebiyle Stok payı başlığının yerine geçti. Mevcut veri kaynağı hâlâ Mikro tüm depolar stoku üzerinden siparişe ayrılan miktardır; WMS raf/toplama verisi değildir. Bu ayrım sütun açıklamasında ve kapsam notunda korunur.

Doğrulama: derleme ve kaynak bazlı pay dağılımı testleri başarılı. İki sipariş arasında aynı iş emrinin kalan payının bölünmesi, fason kaynağının ayrılması ve toplam tutarlılığı test edildi. Yerel tarayıcı görsel kontrolü önceki izin engeli nedeniyle yapılamadı.
