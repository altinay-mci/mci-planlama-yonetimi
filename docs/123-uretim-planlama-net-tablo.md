# Üretim Planlama: net tablo ve sağ ayrıntı paneli

Onaylanan etkileşimli taslak, Sipariş planlama tablosuna uygulandı.

- Sipariş/termin, müşteri/ürün, kalan miktar ve üç üretim aşaması yan yana gösterilir. Müşteri adı satıra sığmadığında kesilmeden sarılır.
- Mamul, yarı mamul ve Blank hücrelerinde bu siparişe ayrılan stok, beklenen giriş ve net eksik miktar birlikte görünür. Sayılar mevcut tahsis hesabından gelir; öneri/minimum miktar hesaplaması değiştirilmedi.
- Siparişin tamamına veya koduna tıklamak sağ ayrıntı panelini açar. Alttaki kalıcı ayrıntı kaldırıldı. Üretim miktarı, stok kontrolü, iş emri oluşturma, iş emri ayrıntıları ve sipariş notu bu panelde korunur.
- Panel Escape, kapatma düğmesi veya dış alana tıklamayla kapanır; klavye odağı panel içinde tutulur ve kapanınca önceki alana döner. Satır Enter/boşlukla açılabilir.
- Excel benzeri mevcut başlık filtreleri ve sıralama korunur.
- Sütunlar düğmesinden her sütun gizlenebilir; en az bir sütun açık kalır. Başlık kenarı sürüklenerek veya sağ/sol oklarla genişlik ayarlanır. Sayısal genişlik girişi ve varsayılana dönüş de bulunur.
- Tercihler mevcut `/api/view-preferences/order-planning` üzerinden oturum kullanıcısına özel, sürüm kontrolüyle sunucuda saklanır. Tarayıcı önbelleği bağlantı hatasında yerel kopyayı korur. Kimlik istek gövdesinden seçilemez; farklı kullanıcıların ayarları ayrıdır.
- Önceki geçerli kişisel ayarlar korunur; bu görünüm için toplu tercih sıfırlaması yapılmadı.

Doğrulama: uygulama derlemesi; gerçek planlama önbelleği üzerinde pay/net hesabı regresyonu; kapalı başlangıç paneli ve ayrıntı içeriğinin React sunucu renderi; iki kullanıcı için ayrı, yeniden açılınca kalıcı genişlik/gizleme testi; eski sürümle yazma reddi. Gerçek kullanıcı tercihleri ve Mikro kayıtları testte değiştirilmedi. GitHub'a gönderim yapılmadı.
