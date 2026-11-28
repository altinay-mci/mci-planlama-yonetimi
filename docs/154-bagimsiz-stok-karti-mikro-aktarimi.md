# Bağımsız Blank / yarı mamul stok kartı aktarımı

Bağımsız stok kartının reçete/rota penceresine Mikro’ya aktar sekmesi eklendi. Önce salt okuma önizlemesi, ardından kullanıcı gönderimi, ardından geri okuma doğrulaması uygulanır. Yeni `/api/mikro-transfer/card-preview` isteği UUID kart kimliği kabul eder; aktif Blank/yarı mamul, ADET birimi, kod/ad uzunlukları ve Planlama yetkisi doğrulanır. Mevcut stok aktarım motoru kullanılır; aynı hedef kart eşitse yeniden oluşturulmaz, farklıysa üzerine yazılmaz. Önizlemeden sonra yerel kart değişmişse aktarım reddedilir.

Bu aktarım yalnız STOKLAR kartını açar (`sto_cins=3`); reçete, rota, ürün tanıtım kartı veya stok hareketi oluşturmaz. Yeni sekmede kapsam açıkça yazılıdır. Reçete ve rotalar ürün bağlantılı mevcut tam aktarım akışından ayrıdır. Çevrimdışıyken gönderim yapılmaz. Gönderilmiş işlemin kimliği kart bazında tarayıcı oturumunda saklanır ve sekmeye dönüldüğünde sonucu izlenir.

Pencere yüksekliği görünür alanla sınırlandırıldı; başlık, sekmeler ve alt düğmeler küçülmez, içerik kendi içinde kaydırılır. Sekmeler ortak görünüme uygun biçimlendirildi. Kullanıcının örnek Blank kartındaki operasyonlar kopyalanıp kaydedilmiş rotadır; bağımsız kart oluşturma kendiliğinden rota eklemez. Kartın kayıtlı rotası değiştirilmedi.

Testler: `test-standalone-card-transfer.mjs`, `test-stock-card-transfer-ui.mjs`, mevcut aktarım ve yetki testleri. Kullanıcının iki örnek kartı için Mikro'da create önizlemesi doğrulandı; gerçek yazma yapılmadı. GitHub'a gönderilmedi.
