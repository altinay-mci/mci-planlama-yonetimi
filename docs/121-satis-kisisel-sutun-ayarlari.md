# Satış tablosunda kişisel sütun ayarları — 14 Kasım 2026

Satış operasyon tablosuna Sütunlar menüsü eklendi. Kullanıcı her sütunu gösterip gizleyebilir; en az bir sütun görünür kalır. Başlıkların sağ kenarı sürüklenerek, klavyede sağ/sol oklarla veya ayarlar panelindeki piksel girişiyle genişlik değiştirilebilir. Varsayılana dön genişlikleri ve görünürlüğü geri alır. Gizli sütunların genişlikleri korunur. Müşteri sütununda uzun adlar kesilmeden satıra sığacak şekilde gösterilmeye devam eder.

Ayarlar `/api/view-preferences/sales-operations` üzerinden sunucunun `.local/view-preferences` dizininde kullanıcı kimliğiyle ayrı tutulur. Mevcut LAN oturumunun proxy tarafından iletilen kimliği esas alınır; istek gövdesinden kullanıcı seçilemez. Yerel erişimde işletim sistemi kullanıcısı kullanılır. Aynı LAN hesabıyla başka bilgisayardan açıldığında sunucudaki görünüm gelir. Sunucuya erişilemezse kullanıcı adıyla ayrılmış tarayıcı önbelleği kullanılır ve durum açıkça belirtilir. Yeni değişiklikler kısa beklemeden sonra otomatik kaydedilir.

Satış tercihleri sipariş planlama tercihlerinden ayrı bir ad alanında saklanır. İki sekme aynı görünümü değiştirirse sürüm kontrolü eski ayarın yenisini ezmesini engeller; yeniden yükleme düğmesi sunulur. Görünüm değişikliği sipariş, stok, hesap veya Mikro verisini değiştirmez.

Kontroller: iki test hesabının birbirinden ayrılması, yeniden açıldığında genişlik/görünürlük korunması, gövdeden kimlik değiştirememe, en son sütunu gizleyememe, geçersiz genişlikler ve eski sürümle yazma engeli geçti. Gerçek kullanıcı tercihleri değiştirilmedi. Eski sipariş planlama tercih testleri ve hesap/görünüm regresyonları geçti. API ve web derlemeleri tamamlandı. GitHub’a gönderilmedi.
