# Üretim kartları, reçeteler ve Mikro hazırlığı

Son güncelleme: 8 Kasım 2026. Yerel kart/reçete akışı uygulandı ve ayrı SQL test veritabanında doğrulandı. Gerçek Mikro bağlantısı ve veri gönderimi henüz yapılmadı.

## Kullanıcının kesinleştirdiği kurallar

- Mevcut ürün kütüphanesindeki ürünler mamuldür.
- Süreç: 3 metre ham madde çubuğu → Blank → yarı mamul → mamul.
- Blank kanalı ve dişi açılmamış; yarı mamul kanalı ve dişi açılmış üründür.
- Ham madde stok birimi kilogram; diğer aşamalar adettir. Bir Blank için kg/adet tüketimi elle girilir. Boydan/densiteden otomatik tüketim hesabı yoktur.
- 1 adet Blank → 1 adet yarı mamul → 1 adet mamul. Kaplamasız mamul de yarı mamul tüketir; ayrıca bir kaplama operasyonu icat edilmez.
- Kaplama varyasyonları aynı yarı mamulü kullanabilir: `180747031080003` ve `180747131080003` → `7470-31080003`.
- Yarı mamulde mamulün ilk `180` bölümü kaldırılır, kaplama hanesi `0` olur ve kalan gövdenin ilk dört hanesinden sonra `-` eklenir.
- Blank: Helix → `HL`; Straight, Straight Gun Point, Former Fluteless ve Former Oil Groove → `ST`.
- Malzeme: HSS-E → `HSS`; HSS-E-PM → `PM`.
- Örnekler: `HL-BL-HSS-M03`, `HL-BL-PM-M03`, `ST-BL-HSS-M03`.
- Yalnız DIN376 için sonuna ` DIN376` eklenir. Diğer DIN normları şimdilik yazılmaz.

## Ekran kullanımı — kullanıcının son düzeltmesi

Reçete işlemleri ürün bazındadır. Ayrı Üretim / Reçeteler menüsü kaldırıldı.

1. **Ürünler** listesindeki ürün satırının sağında **Reçetelerini oluştur** düğmesine basın. Aynı düğme ürün detayının sağ üstünde de bulunur. Düğme satırın ürün detayına gitme olayını tetiklemeden yalnız o ürünün reçete penceresini açar.
2. Pencerede seçilen mamulün kodu/adı, kendi Blank ve yarı mamul kodları otomatik önizlenir. Başka ürün seçme veya toplu ürün arama adımı yoktur.
3. **Bu ürünün reçetelerini oluştur** ile kendi üretim kartları ve sabit 1→1→1 bağlantıları kaydedilir. Kayıtlı reçete varsa doğrudan mevcut tüketim alanları açılır.
4. Aynı pencerede ham maddeyi kod/adla arayın, seçin ve kg/adet girerek reçeteyi kaydedin. Gerekirse **Ham madde tanımla** ile yine pencere içinde kart ekleyin. Kullanıcının son kararıyla genel HSS/PM ataması yapılmaz; ham madde ve kg/adet seçimi Blank bazında Planlama’ya aittir. Kaynaktan 67 kart yerel listeye alındı; bkz. 19 numaralı belge.
5. Ortak Blank başka mamullerde de kullanılıyorsa, kaç mamulün etkileneceği gösterilir. Ortak kartları çoğaltma yoktur.
6. **Bu ürünün Mikro aktarımını kontrol et** yalnız açık mamulün zincirini inceler. Paket indirilebilir; Mikro’ya gönderim yapmaz. Tüketim alanlarında kaydedilmemiş değişiklik varsa önce kayıt gerekir.

Üretim kodlama kuralları mevcut **Algoritmalar** sayfasına taşındı. Planlama yeni sürüm kaydeder; mevcut kart ve bağlantılar kendiliğinden yeniden kodlanmaz.

## Veri modeli ve tutarlılık

Migration `Production1794000003000`, `synchronize=false` ile üç tablo ekler:

| Tablo | Alanlar ve ilişki |
| --- | --- |
| ProductionCard | Ham madde/Blank/yarı mamul; benzersiz kod ve fiziksel kimlik; ad, malzeme, birim, JSON özellikler, revision |
| ProductionLink | Mamul Product → bir Blank + bir yarı mamul; kullanılan kodlama sürümü |
| ProductionRecipe | Tek çıktıya tek tüketim satırı; çıktı ProductionCard veya Product; tüketilen ProductionCard; decimal(28,9) miktar ve revision |

Blank kimliği, onaylanan kod yapısına göre malzeme + HL/ST grubu + nominal çap + kodda yazılan DIN ekidir. Yarı mamul kimliği, mamulün kaplama hariç kodlama özellikleridir. Kaplama değişimi yarı mamulü çoğaltmaz. Bağlantılar/reçeteler yabancı anahtarla korunur; tek çıktı/pozitif tüketim/birim koşulları SQL’de de denetlenir.

Yazımlar mevcut ürün yazma kilidiyle sıralanır. Önizleme sonrası ürün revision veya algoritma sürümü değişirse kayıt 409 ile durur. Blank reçetesinde revision kontrolü eski ekranın yeni kaydı ezmesini önler. Planlama yazar; Ar-Ge görüntüler. Pilot rol seçicisi gerçek kullanıcı kimlik doğrulaması değildir.

Mamul kodu/kodlama özellikleri değiştirilirse kendi üretim bağlantısı ve reçetesi audit kaydıyla kaldırılır; ürün **bağlantı gözden geçirilmeli** olarak işaretlenir. Yeniden türetme gerekir. Ortak kartlar ve diğer mamullerin bağlantıları korunur. Yalnız Ar-Ge ölçüsü değişimi bu işlemi tetiklemez. Mamul silme kendi reçete/bağlantısını kaldırır, ortak kartları silmez.

Yeni kart/reçete denemeleri yalnız MciProductTest içinde yapıldı; PDM mamullerine toplu türetme uygulanmadı.

## Mikro resmî belge incelemesi

Resmî API belgesinde stok ve ürün reçetesi ayrı kayıt işlemleridir:

- [StokKaydetV2](https://apidocs.mikro.com.tr/apis/stok/paths/~1api~1apimethods~1stokkaydetv2/post): `Mikro.stoklar[]`.
- [UrunReceteKaydetV2](https://apidocs.mikro.com.tr/apis/urun-recete/paths/~1api~1apimethods~1urunrecetekaydetv2/post): `Mikro.evraklar[].satirlar[]`.
- [UrunRotaKaydetV2](https://apidocs.mikro.com.tr/apis/urun-rota/paths/~1api~1apimethods~1urunrotakaydetv2/post) ayrı rota işlemidir; ürün bazlı yerel rota tanımlama sonraki kullanıcı isteğiyle eklendi, bkz. [15 numaralı belge](15-urun-bazli-uretim-rotalari.md).
- [Kurulum](https://apidocs.mikro.com.tr/install): MikroDesktopAPI Windows servisidir; API sürümüne uygun bağlantı kurulmalıdır.
- [STOKLAR alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/stoklar): stok kodu 25, stok/yabancı ad 127 karakter. Önizleme boş adları ve bu uzunluk sınırlarını denetler.
- [URUN_RECETELERI alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_receteleri): ana stok/miktar/birim ve tüketim stok/miktar/birim alanları reçete paketine eşlenir.

Yerel paket stokları ham madde → Blank → yarı mamul → mamul sırasıyla; reçeteleri Blank → yarı mamul → mamul sırasıyla hazırlar. Aynı ortak stok/reçete pakette tekrar edilmez. `rec_anamiktar=1`; Blank tüketimi manuel kg, sonraki adımların tüketimi 1 adettir.

**Önerilen, henüz Mikro test firmasında doğrulanmamış eşlemeler:** ham madde sto_cins=1 (İlk Madde), Blank=2 (Ara Mamul), yarı mamul=3, mamul=4; birinci birim KG/ADET, reçete birim işaretçisi 1. Bu alanları hedef firmanın gerçek stok/birim düzeniyle doğrulamadan canlı gönderim açılmayacak. Özellikle ham madde için İlk Madde/Temel Hammadde tercihi firmaya göre kesinleştirilmeli.

Paket kimlik doğrulama bilgisi içermez. Gerçek gönderici, mevcut stok/reçete sorgusu, kontrollü güncelleme, başarısız aktarımı tekrar deneme ve gönderim sonuç takibi henüz uygulanmadı. Mikro veritabanına doğrudan SQL yazımı yapılmadı.

## Açık konular ve sonraki kabul adımı

- Mikro sürümü, ürün/lisans, test firma kodu/yılı, API adresi ve yetkili kullanıcı henüz belirtilmedi. Sırlar sohbetten alınmayacak; bağlantı aşamasında yerel güvenli ayarlara girilecek.
- Test firmasında stok cinsi, birim ve reçete alanları doğrulanacak; önce tek tam zincir, sonra aynı yarı mamulü paylaşan iki kaplama varyasyonu ile denenecek.
- Mevcut Mikro stoğu/reçetesi varsa otomatik üzerine yazma yok: önce fark önizlemesi, ardından kontrollü eşleme/yazma politikası uygulanacak.
- Kullanıcı kararıyla özel mamulün yarı mamul kodlandırması sonraya bırakıldı. Mevcut standart ürün testleri bu kural beklenmeden sürer; `180` kuralı özel kodlara zorlanmaz.
- UNC/UNF/BSP/UNJF blank çap yazımı belirlenmedi; M... dışı çaplar açık hata ile durur.
- Soğutma ve sol diş son ekleri yarı mamulde korunur (uygulama varsayımı; kullanıcıyla örnek üzerinden teyit edilecek). Blank için henüz bu özellikleri ayıran yeni kod parçası tanımlanmadı.
- Üretim kartlarının isimleri temel malzeme/ölçü/tip/DIN bilgileriyle oluşturulur; ayrı eski yarı mamul/Blank ad eşleme dosyası verilmedi.
- Fire, operasyon maliyeti, iş emri, stok hareketi ve üretim gerçekleşmesi bu aşamada yoktur. Ürün rotaları sonraki kullanıcı talebiyle eklendi; güncel kapsam 15 numaralı belgededir.
- Kullanıcı/sunucu/LAN konuları kullanıcının kararıyla sona bırakıldı. Görsel tarayıcı testi önceki erişim engeli nedeniyle yapılmadı; derleme, gerçek SQL ve HTTP kontrolleri yapıldı.

## Çalışma planı ve kabul ölçütleri

| Aşama | Bağımlılık | Çıktı ve kabul ölçütü | Durum |
| --- | --- | --- | --- |
| Yerel kod türetme | Onaylı HL/ST, malzeme, DIN, yarı mamul kuralları | Verilen iki mamul aynı yarı mamulü/Blank’ı kullanır; tekrar kayıt çoğaltmaz | SQL testinde geçti |
| Yerel reçeteler | Kartlar ve elle kg/adet | Doğru malzeme/birim, 1→1→1, pozitif miktar, eski revision reddi | SQL testinde geçti |
| Aktarım ön kontrolü | Tam reçete zinciri | Eksikler/alan limitleri gösterilir, tekrarsız JSON önizleme; dış sisteme yazım yok | Uygulandı ve test edildi |
| Mikro test firması | Gerçek sürüm/bağlantı/izinler ve firma eşlemeleri | Tek zincirin stok/reçete okuma-yazma/yeniden deneme doğrulaması, audit | Bekliyor |
| Canlı aktarım | Test firma kabulü, yedek ve kontrollü eşleme | Onaylanan farkların sonuç takibiyle gönderimi | Bekliyor |

## Doğrulama kaydı

- `pnpm build`: API ve React TypeScript kontrolleri, üretim derlemesi başarılı.
- `pnpm test`: 19 çekirdek testi geçti; kullanıcının iki örnek kodu, HL/ST beş kanal tipi ve DIN376 kuralı dahil.
- `pnpm test:web-selection`: 5 çoklu seçim/çap-hatve testi geçti.
- `pnpm test:db`: ayrı MciProductTest üzerinde bütün entegrasyon grupları geçti. İki kaplama varyasyonunun ortak kartları, kaplamasız reçete, 0,00123 kg/adet örneği, yanlış malzeme, rol/revision/sürüm kontrolleri, yeniden türetme ve mamul silme kontrol edildi. Test kayıtları temizlendi.
- `pnpm test:http`: canlı API üzerinden üretim önizlemesi, DTO doğrulaması ve mevcut ürün akışları geçti. Pilot kart/reçete sayıları değişmedi.
- Son durum: web HTTP 200, API health ok, 12.757 mamul; üretim kartı/bağlantı/reçeteleri henüz sıfır. Kullanıcının inceleyerek oluşturması bekleniyor. Geliştirme sunucuları açık bırakıldı.

## Ürün bazlı ekran düzeltmesinin doğrulanması

TypeScript/API/web derlemesi başarılı. SQL testine, seçilen mamulün yalnız tek satırlı reçete görünümü, mevcut ham madde/kg miktarı ve ortak Blank kullanan iki mamul sayacı eklendi. HTTP testine ürün UUID doğrulaması ve ürün bazlı okuma eklendi. Pilot ürünleri ve reçeteleri bu kontrollerde değiştirilmez. Görsel tarayıcı doğrulaması yapılmadı.

## Pasif tanımlama alanları — rol görünürlüğü düzeltmesi

Ar-Ge çalışma alanında ham madde/reçete/rota yazımı kapalıdır. Önceki pencerede bu neden açıklanmıyordu ve ana rol seçicisi pencerenin arkasında kalıyordu. Reçete penceresine çalışma alanı seçicisi, görüntüleme modu açıklaması ve Planlama’ya geç düğmesi eklendi. Planlama seçimi mevcut API rol başlığını da günceller; sunucu yetki kuralları değiştirilmedi. Kayıt sırasında alanlar kilitliyse işlem göstergesi görünür. Ham madde yoksa ilk kartı ekleme açıklaması gösterilir. TypeScript/API/web derlemesi geçti; pilot verisinde değişiklik yapılmadı.

Reçete/rota alanlarının tanımlama, düzenleme ve kaldırma yetkisi kullanıcı tarafından tamamen Planlama personeli olarak kesinleştirildi. Uygulamanın mevcut Planlama yazma / Ar-Ge görüntüleme kuralı korunur.
