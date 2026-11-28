# Ayrı stok kartı oluşturma

Ürün türü filtresinin altında Mamul stok kartı aç, Yarı mamul stok kartı aç ve Blank stok kartı aç düğmeleri bulunur. Mamul düğmesi mevcut standart/özel ürün algoritması ekranına gider; kod kuralları ve ithal/üretilen ayrımı korunur. Yarı mamul ve blank düğmeleri bağımsız kart formunu açar. Tür değiştirilemez; stok kodu (25), Türkçe ad (127), HSS-E/HSS-E-PM malzeme seçimi ve ADET birimi kaydedilir.

`POST /api/production/stock-cards` Planlama yetkisi ister. Ürün, üretim kartı ve dış stok kataloğunda aynı kod varsa reddeder. Ortak ürün yazma kilidi ve transaction kullanılır. İstek UUID'si aynı kayıt tekrarında ikinci kart oluşturmaz; farklı içerikle kullanılırsa reddeder. Kart yerel ProductionCard kaydıdır; Mikro'ya otomatik gönderilmez, stok hareketi veya kendiliğinden reçete/bağlantı oluşturmaz. Sonraki Mikro aktarımında uzak kod çakışması ayrıca kontrol edilmelidir.

Başarılı kayıt ilgili türün ilk sayfasını yeniler ve yeni kartın reçete/rota ekranını açar. Planlama dışındaki roller bu API'ye yazamaz. SQL şeması değişmedi.

Testler: `node scripts/test-manual-stock-card.mjs` (gerçek SQL'de sahipli test kartları transaction sonunda geri alınır), `node scripts/test-manual-stock-card-ui.mjs`, auth ve derleme kontrolleri. GitHub'a gönderim yapılmadı.
