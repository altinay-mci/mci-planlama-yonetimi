# Rota reçete depo ve ürün oluşturma düzeltmeleri

18 Kasım 2026 tarihli kullanıcı belgesindeki altı konu ve devamındaki ürün oluşturma talepleri birlikte ele alındı.

1. Boş Blank rotasında taşlama uyarısı gösterilmez. Operasyonlar eklendiğinde CG eksik veya süresi sıfırsa uyarı sürer; eksik süre tamamlanmış sayılmaz.
2. Rota kütüphanesi kopyalanan satırlara kaynak rota kimliği, sürümü ve satır konumunu ekler. Kaynakta boş iş merkezi bulunan satır bu kaynağa karşı doğrulanarak kaydedilir. Rastgele boş merkez kabul edilmez; eski kaynak sürümü engellenir. Kaynak rota değiştirilmez.
3. Yeni reçete satırlarında tüketim ilk işlem safhasına bağlanır (`rec_safha_no=1`). Operasyonlar yürütme sırasıyla kimlik alır, bağlı kimlik sonraki operasyonu gösterir; son operasyon 0'a bağlıdır. Böylece Mikro ağacında alt ürün operasyonların altında görünür.
4. Süreler saniye olarak korunur: hazırlık bir kez, işlem adediyle çarpılır. Rota tespit modu 1 olarak kalır. Operasyon/merkez/süre düzenlemelerinde değişen satırın hazırlık ve işlem değerleri birlikte gönderilir; yapısal kopyalamada da bütün süreler aktarılır. M58 örneğindeki 60 + 60 değerleri tahminen değiştirilmedi.
5. Ürün kartındaki Genel depo (0), DEPOLAR'da satırı bulunmasa da tanınır. Ürün kartı ve mevcut depo doğrulamaları korunur. İş emri aşamasında sanal Genel depo da geçerli depo listesine eklenir.
6. Kaplama varyantında ortak yarı mamul, içeri aktarma kimlik özeti yerine fiziksel özelliklerle doğrulanır. Kaynakta ona bağlı gerçek Blank kartı korunur. Malzeme, çap, diş sistemi, DIN, kanal, form, tolerans, hatve, yön ve soğutma farklılıkları birleştirilmez; belirsiz Blank bağlantısı engellenir.

Ürün oluşturma değişiklikleri:

- Yeni özel ürün ana kodları 5 rakamdır; varsa soğutma, sol diş ve OAL ekleri ayrıca eklenir. Eski ana kodlar otomatik değiştirilmez.
- Kaydedilmiş algoritmada kanal/form uyumluluğu eksikse bilinen kanal ve form kodlarından temel kurallar uygulanır. Helix için Form B hem istemcide hem sunucuda reddedilir.
- Algoritma ekleme ve düzenleme, Ürün oluştur sayfasındaki açılır alana taşındı. Ayrı algoritma sekmesi kaldırıldı; eski sayfa durumu aynı ürün oluşturma alanını açar.

Aktarım testlerinde Windows'un geçici dosya kilidi nedeniyle kaydı durduran yerel yeniden adlandırma hatası da doğrulandı. Yalnız yerel dosyanın yeniden adlandırması sınırlı olarak tekrar denenir; Mikro çağrıları tekrar gönderilmez.

Doğrulama:

- `test-nov18-production-fixes.mjs --live`: M58 Blank rotasını kopyalama/kaydetme/geri okuma; M24 kaplama varyantında mevcut yarı mamul ve Blank kullanımını oluşturma akışında doğrulama; 5 rakamlı özel kod oluşturma. Yerel SQL denemeleri geri alınır, test ürünü bırakılmaz. Mikro'ya yazılmaz.
- Aktarım modeli M58 reçetesinde safha 1, sıralı rota bağlantıları ve yerel saniye değerlerini içerir.
- Rota kütüphanesi, yerel süreler, boş merkez doğrulaması, aktarım kimlikleri, genel depo ve ürün oluşturma gezinimi regresyon testleri çalıştırılır.

Mikro alan tanımları: [Ürün rotaları](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari), [Ürün reçeteleri](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_receteleri). Rota tespit tipinde 0 operasyon detayını, 1 rotada verilen değerleri kullanır.

Bu değişiklik mevcut Mikro iş emirlerini veya kaynak rotalarını otomatik değiştirmez. Mevcut hatalı aktarımın safha düzeltmesi yeni aktarım önizlemesinde gösterilir. Canlı üretim talebi/iş emri oluşturulması doğrulama amacıyla yapılmaz.
