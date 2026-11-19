# Satış operasyon — 14 Kasım 2026

Sol menüde Satış operasyon ekranı eklendi. Sipariş miktarı, sevk edilen ve kalan miktar ayrı sütunlardadır. Mamul stok payı, yarı mamul/kaplamasız stok, fason beklenen payı ve yarı mamul üretimi yan yana gösterilir. Müşteri, ürün/üretim/sipariş kodu, termin ve durum filtreleri vardır. Sayfalama 20 satırdır.

Durumlar simgeli renkli etiketlerdir: stoktan karşılanıyor, kısmen karşılanıyor, fason iş emri var, üretimde, iş emri bekliyor ve kontrol gerekli. Etikete veya stok simgesine basınca karşılama ayrıntıları açılır. İş emrine basınca operasyonlar ve tamamlama fişleri gösterilir. Ekranda iş emri oluşturma/düzeltme yoktur.

Operasyon ilerlemesi mevcut tamamlama fişleriyle hesaplanır. Her operasyonun tamamlanan/planlanan oranı 0–100 arasında sınırlanır; genel yüzde operasyonların eşit ağırlıklı ortalamasıdır. Yüzde halkası, çubuk yerine küçük operasyon göstergeleri ve mevcut operasyon açıklaması bulunur. Rota veya ölçülebilir plan miktarı yoksa yüzde uydurulmaz. Bu oran teslim tarihi tahmini değildir.

Fasona çıkış varsa firma, tarih, miktar ve geçen gün gösterilir. Yalnız fason iş emri varsa fiziksel sevk yapılmış sayılmaz: “Sevk bekliyor / çıkış fişi bulunamadı” gösterilir.

Mevcut planlama payları ve termin önceliği kullanılır. Kaplamasız mamul eşdeğerliği aynı yarı mamulü 1:1 tüketen reçeteyle sınırlandırılır; stok birden fazla siparişe tekrar dağıtılmaz. Çok bileşenli reçetelerde yarı mamul stokları toplanarak yanlış mamul eşdeğeri üretilmez.

Stok kaynağı halen Mikro stok toplamıdır. BiWMS toplama/bloke kaynağı bağlı olmadığından stokta olma kesin sevk yetkisi olarak sunulmaz. Mevcut Planlama erişimiyle açılır; satış ekibine ayrı kullanıcı/rol yetkilendirmesi bu değişikliğe dahil değildir.

Test: 262 gerçek önbellek siparişinde miktarların korunması ve stok paylarının tekrar dağıtılmaması; simge, yüzde halkası, bilinmeyen ilerleme ve salt okunur ekran sunucu renderi geçti. Tip kontrolü ve üretim derlemesi geçti. Tarayıcıda görsel kontrol yapılmadı. GitHub’a gönderilmedi.

## Onaylanan görünüm: Odak Masası

Kullanıcının seçtiği üçüncü tasarım uygulandı. Dokuz sütunlu geniş tablo yerine solda Sipariş/Müşteri, Kalan ve Durum sütunlarından oluşan 20 satırlık liste; sağda kalıcı seçili sipariş paneli vardır. Bir satıra veya satır düğmesine basmak sağ paneli değiştirir. Sipariş miktarı, sevk edilen ve kalan miktar panelin başında ayrı gösterilir. Mamul stoku, yarı mamul/kaplamasız stok, yarı mamul üretimi ve fason/kaplama aşamaları dikey akışta gösterilir. İş emri ve yüzde düğmeleri mevcut operasyon/fiş detayını açar. Önceki stok detay popup'ı kaldırıldı. Sayfa ve seçili sipariş, mevcut kullanıcıya bağlı görünüm saklama mekanizmasıyla hatırlanır. Dar ekranlarda panel listenin altına iner.

Hesaplama veya Mikro yazma akışı değişmedi. Üç sütun/20 satır, seçili sipariş miktarları, üretim yüzdeleri ve salt okunur detay paneli gerçek önbellek verisiyle sunucu renderinde kontrol edildi. Yerel web, API sağlık ve LAN HTTPS adresleri 200 yanıtı verdi.

## Son değişiklik: tek satırlı tam genişlikte tablo

Kullanıcının sonraki talebiyle sağdaki kalıcı detay paneli kaldırıldı. Her sipariş tek satırda; sipariş, termin, müşteri, ürün/sipariş kodu, sipariş miktarı, sevk, kalan, mamul, yarı mamul/kaplamasız, fason, üretim ilerlemesi ve durum sütunlarıyla gösterilir. Uzun adlar hücreyi büyütmez; tam içerik açıklama penceresinden görülebilir. İş emri/ilerleme düğmesi operasyon fişlerini açar. Fason firma ve çıkış tarihi ayrıntı penceresinde korunur. Dar ekranlarda okunaklılığı korumak için tablo yatay kaydırılabilir. Hesaplar ve veri kaynakları değişmedi.
