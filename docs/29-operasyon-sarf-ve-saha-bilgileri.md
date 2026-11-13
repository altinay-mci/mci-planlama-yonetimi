# Operasyon sarfları ve sahadaki sarf bilgi ekranı

9 Kasım 2026. Kullanıcı yanıtları son durum olarak esas alındı.

## Kesin kapsam

Sarf Malzeme, uygulamada kullanılacak grup adıdır; Mikro stok kategori açıklaması olarak filtrelenmez. Kaynak MikroDesktop_SBACNC, stok cinsi Tüketim Malzemesi (7), ana muhasebe hesabı 157.01 ve altlarıdır. 860 aktif kart yerel ProductionConsumable kataloğuna alındı: yağ 2, kanal/diş açma taşları 352, ambalaj 45, diğer sarf 461. Sekiz kartın kullanılabilir birimi yoktur; listede birim eksik görünür ve operasyona seçilemez. Kaynakta olmayan birim uydurulmadı.

Mikro yalnız SELECT ile okundu. Yerel şema geçişleri ve katalog aktarımı öncesi COPY_ONLY/CHECKSUM yedek alınarak VERIFYONLY doğrulandı. Mevcut ürünler, kartlar, aileler, algoritmalar, reçete/rota içerikleri ve referanslar snapshot karşılaştırmasıyla korundu. Katalog aktarımı tekrarında 860 kart atlandı; mükerrer kart açılmadı. Kanıtlar .local/consumables-backup.json, consumables-before.json, consumables-import-result.json ve MikroDesktop_SBACNC-consumables-15701.json içindedir.

## Rotada kullanım

Ürün → Reçete ve rota → ilgili aşama → operasyon → **Sarf ekle**. Stok kodu/adı ve muhasebe alt grubu ile arama yapılır. Örneğin Swiss Type Lathe (K) için sarflar o kartın K adımına eklenir. Aynı genel operasyonun başka ürünlerdeki tanımı kendiliğinden değişmez; aynı fiziksel Blank/yarı mamul kartına farklı mamullerden ulaşılması aynı kartı gösterir.

Her sarfta stok birimi, sarf miktarı ve **bu miktarla üretilebilen adet** tanımlanır. Kapasite boş başlar; uydurma bir kapasite kaydedilmez. Örnek 1 ADET taş ile 1000 ürün. İş miktarı 2500 olursa 2,5 ADET teorik tüketim, 3 ADET ihtiyaç ve 0,5 ADET hesaplanan kalan görünür. Hazırlık veya işlem süreleri bu seçimle değişmez.

ADET biriminde tam ihtiyaç yukarı yuvarlanır, teorik tüketim korunur. Kilogram/metre/paket gibi birimlerde kendi stok birimiyle ihtiyaç hesaplanır; ADET yuvarlaması uygulanmaz. Birim dönüşüm katsayıları kaynakta saklanır; stok bakiyesi dönüşümü veya stoktan düşüm bu modülün işi değildir. Çok küçük/hesap hassasiyeti dışında sonuçlarda sahte sıfır yerine doğrulama gerekir.

Aynı sarf aynı operasyon adımında iki kez eklenemez; farklı operasyonlarda kendi kapasitesiyle kullanılabilir. Rota sıralaması değişince seçim ilgili operasyon nesnesiyle taşınır. Planlama yazar; Ar-Ge görüntüler. Ar-Ge veya istemci parametresi sunucu yetkisini aşamaz.

## Sahadaki Sarf Malzemeler

**Son kullanıcı kararı:** Bu ekran stok bazında bakiye veya gerçek tüketim hareketi tutmaz. Hesaplanan kalan yalnız ilk iş emrine bağlı bilgi olarak saklanır; başka iş emrine devredilmez. Önceki olası devir önerileri geçersizdir.

Rotayı kaydedin, aynı ekranda **iş emri numarası** ve üretim miktarını girip **Saha bilgi kaydını oluştur** düğmesini kullanın. İş emri numarası bu aşamada elle girilen referanstır; Mikro'dan iş emri okuma/gönderme entegrasyonu yapılmadı. Yan menüde **Sahadaki Sarflar** ekranı iş emri, ürün, aşama, operasyon, sarf, tüketim, tam adet ihtiyacı ve hesaplanan kalanı gösterir. Kullanılabildiği ürünler, güncel aktif ürünlerin rotalarında aynı sarfın seçilmiş olmasından türetilir. Bu bilgi, kayıtlı rotalar dışındaki tüm teknik uygunlukların doğrulandığı anlamına gelmez.

Aynı iş emri + ürün + aşama yeniden kaydedilirse bilgi kaydı güncellenir ve önceki hali işlem geçmişine alınır. Aynı veriyle tekrar kayıt yeni satır/sürüm oluşturmaz. Farklı iş emri aynı sarfta önceki kalanı kullanmaz. Planlama yanlış bilgi kaydını sürüm kontrollü kaldırabilir; bu silme stok veya ürün kaydını etkilemez. Ürün/rota daha sonra değişirse eski iş emri bilgi değerleri kendiliğinden yeniden hesaplanmaz; kaynak rota sürümü ve anlık değerler saklanır. Uygun ürün listesi ise güncel rotalardan okunur.

## Teknik model ve sınırlar

ProductionConsumable: kaynak GUID, kod/ad, muhasebe alt hesabı, birimler, aktiflik, kaynak hash/zamanı. 1794000009000 migration yalnız yeni tablo ekler.

Rota JSON adımlarında consumables dizisi: consumableId, quantity, unitIndex, basis=output, basisQuantity. Kapasite ve miktar sunucuda doğrulanır. Katalog referansı/birimi/aktiflik kontrol edilir; orijinal süre alanları korunur. JSON bağları uygulama katmanında doğrulanır; katalog için silme ekranı yoktur.

ProductionFieldConsumable: iş emri, ürün/stage, rota sürümü, üretim miktarı, sarf hesaplarının snapshot JSON'u, revision ve tarihler. 1794000010000 migration yalnız yeni tablo ekler. Gerçek stok bakiyesi, rezervasyon, yeni iş emrine devir, fiili tüketim kaydı veya Mikro stok hareketi oluşturmaz.

Katalog, saha ve rota uçları LAN giriş/rol korumasından geçer. Şema ve katalog kullanıcı verileri üzerine topluca yazmaz. Mikro sarf API eşlemesi henüz doğrulanmadı; yerel aktarım taslağı bunu açıkça belirtir. Katalog veya saha verisi varken migration geri alma durdurulur.

## Doğrulama

Ayrı MciProductTest DB'de sarf ekleme/yeniden okuma, operasyon taşıma, çoklu operasyonda farklı sarf, aynı adımda tekrar reddi, pasif/boş birim/geçersiz kapasite reddi, stale revision, Ar-Ge yazma reddi, 2500/1000 hesabı, farklı iş emirlerinin bağımsızlığı, bilgi silme sürüm kontrolü ve kilogramda ADET yuvarlamama testleri geçti. Test kayıtları yalnız test DB'de oluşturulup temizlendi. Pilot üzerinde sahte sarf seçimi veya iş emri bilgi kaydı oluşturulmadı.

27 frontend yardımcı testi, SQL regresyonları, HTTP katalog/DTO/yetki testleri, HTTPS LAN giriş/rol testleri ve derleme geçti. M08'in kaynak 11 operasyonu/gramajları ve süre hesapları tekrar kontrol edildi. Tarayıcı üzerinden görsel doğrulama yapılmadı.
