# Sipariş planlama ERP sütunları ve anlık miktar hesabı

Sipariş tarihi, termin, sipariş/satır, müşteri, ürün, kalan sipariş, Mamul/Yarı mamul/Blank ve inceleme ayrı sütunlardır. İki noktalı bilgiler etiket–değer düzenindedir; ürün kodu, açıklama, kısa kod doğrudan gösterilir. Net toplam ihtiyaç önceki karar gereği brüt ihtiyaçtan ayrıdır.

Her aşamada açık iş emri numarası ve kalan beklenen miktarı listelenir. Numaraya tıklanması operasyon penceresini o iş emri seçili açar. Yeşil renk yalnız Mikro SIPARIS_ESLEME tablosunda gerçek sipariş GUID–üretim malzeme planı çıktı GUID bağlantısı bulunduğunda uygulanır. Hesaplamanın ayırdığı pay ayrıca yazılır; fiziksel Mikro bağlantısı olarak sunulmaz.

Miktar alanları ürün kodu bazında ortak planlama miktarıdır. Aynı ürün farklı siparişlerde görünüyorsa girişler eşzamanlıdır. Kaynak veriler ve beklenen girişler aynı calculateRequirements motoruyla tarayıcıda hesaplanır; sunucu 400 ms sonra doğrular. Bu işlem kayıt/talep/iş emri oluşturmaz. Miktar temizlendiğinde otomatik öneriye dönülür. Alt aşamaya elle miktar verildiyse bu açık tercih korunur. Girilen miktarları temizle tüm elle planlanan miktarları kaldırır.

Toplanan miktar BiWMS kaynağı bağlı olmadığı için — gösterilir. Kaplamasız mamul stoğu yalnız reçetede açıkça bağlı ve adı kaplamasız/BF olarak doğrulanmış mamul için gösterilir; koddan tahmin edilmez, yoksa — gösterilir.

Stok engelleri (mamul→yarı mamul ve yarı mamul→Blank) korunur. Blank→hammadde engeli yoktur. Kontroller: tam derleme, test-planning-quantities, test-planning-existing-materials, test-production-stock-guard ve test-order-plan-scope. Tarayıcı görsel doğrulaması yapılmadı.
Gerçek test kaynağıyla test-planning-live-preview.mjs geçti: 190 sipariş/201 beklenen giriş, 31 sipariş bağlantılı iş emri okundu. 700 adet mamul denemesinde tarayıcı motorunun bütün satır sonuçları API hesaplamasıyla aynı bulundu; ERP kaydı oluşturulmadı.
Yerleşim geri bildirimi sonrası tablo 6 sütuna toplandı: Sipariş/Termin, Müşteri/Ürün, Kalan, Mamul, Yarı mamul, Blank. İncele/Planla ilk sütuna taşındı. Sabit 2200px alt sınırı bu görünümde kaldırıldı; genişlikler ekranın yüzdesiyle dağıtıldı. Üretim adedi ve butonlar hücre içinde alt alta yerleştirildi. Veriler ve hesaplama davranışı değişmedi. Web derlemesi başarılı.
