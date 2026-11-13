# Yerel test tanımları ve rota listeleri

8 Kasım 2026. Kullanıcının açık isteğiyle Mikro test kopyasında daha önce salt okunur incelenen **11 operasyon, 53 iş merkezi ve 17 grup**, uygulamanın kendi veritabanına yerel referans tanımları olarak eklendi. Mikro veritabanına yazma, Mikro API çağrısı, otomatik eşitleme veya ürün/reçete/rota aktarımı yapılmadı.

## Kullanım

**Ürünler → Reçetelerini oluştur → Üretim rotası → Operasyon ekle**:

1. Operasyonu kodu ve adı görünen listeden seçin. Boş açıklama otomatik dolar. Operasyon değiştirildiğinde otomatik açıklama yenilenir; kullanıcı özel açıklama yazdıysa korunur.
2. Üretim yeri türü olarak **İş merkezi** veya **İş merkezi grubu** seçin.
3. İlgili listeden kod/ad seçin. Tür değiştirildiğinde önceki seçim temizlenir; aynı kod metni bile olsa merkez ve grup birbirine karıştırılmaz.
4. Grup seçildiğinde o gruba bağlı merkez kodları gösterilir. Merkez seçimi gruptan otomatik yapılmaz ve seçilen operasyon için makine uyumluluğu tahmin edilmez.
5. Hazırlık ve adet başına işlem süresini saniye olarak girip rotayı kaydedin. Sıra değiştirme/kaldırma ve ortak rota uyarıları devam eder.

Tanımlama/düzenleme yetkisi yalnız Planlama’dadır. Ar-Ge görüntüler. Tanımlar bu aşamada değiştirilebilir bir yönetim ekranı değil, yerel test kataloglarıdır. Kullanıcı/sunucu kimlik doğrulaması sonraki aşamadadır.

## Saklama ve kaynak

- Migration: `ProductionReferences1794000005000`.
- Tablo: `ProductionReference`; id, kind (operation/center/group), code, name, dataJson, active. Tür/kod birlikte benzersizdir. Aynı kod farklı türlerde bulunabilir.
- JSON alanında grup üyelikleri, kaynak test veritabanı adı, çıkarım zamanı ve veri SHA-256 değeri saklanır.
- Paketlenmiş kaynak: `apps/api/src/seeds/production-references.json`. Yalnız kod, ad ve merkez grup üyeliklerini içerir; ürünler, stok miktarları, reçeteler, süreler veya gizli bağlantı bilgileri taşınmaz.
- Kaynak inceleme zamanı: 08.11.2026 17:37:07 +03:00. Yerel üretim veri çıkarımı SHA-256: `754dfae5c190c30a2c6e23171514176a43f1192c2f7180b0ae19a4a07dcf435f`.
- Uygulama çalışma sırasında Mikro SQL’e bağlanmaz; listeleri kendi veritabanından okur. Yerel uygulama uç noktası: `GET /api/production/references`.
- Bu migration mevcut ürünleri, ortak kartları ve rota JSON kayıtlarını değiştirmez. Yinelenen migration tekrar çalışmaz; katalog 81 satırdır.

## Rota kayıt davranışı

Rota satırına `workCenterType: center | group` eklendi. Sunucu, seçilen operasyonun ve merkez/grubun aktif yerel tanımlarda bulunmasını kontrol eder; yanlış tür veya katalog dışı kod 400 ile reddedilir. Saklanan kodlar kaynak katalogdaki yazıma çevrilir. Eski rota kayıtlarında tür alanı yoksa okurken center varsayılır; yerinde toplu veri dönüşümü yapılmaz.

Eski serbest yazılmış kod listede yoksa ekranda “Eski kayıt, listede yok” şeklinde görünür. Sessiz değiştirme yapılmaz; tekrar kaydetmek için geçerli tanım seçmek gerekir. Mevcut zorunlu üretim yeri kuralı korunur. Kaynak Mikro’daki boş iş merkezleri bu değişiklikte içeri aktarılmadı.

Önceden hazırlanmış Mikro rota **taslağı**, grup seçimini tür 1, tekil merkezi tür 0 olarak ayırır. Taslak gönderim değildir; gerçek Mikro süre/birim eşlemesi hâlâ bekler. API ve entegrasyonun sona bırakılması kararı değişmedi.

## Doğrulama

- TypeScript/API ve Vite derlemesi.
- Seçim testleri: operasyon açıklaması, özel açıklamanın korunması, tür değişiminde seçimin temizlenmesi, merkez/grup ayrımı, bilinmeyen kod ve geçersiz süre.
- Ayrı MciProductTest: 11/53/17 katalog sayımı, grup üyeliği, geçerli tekil merkez/grup kayıtları, bilinmeyen kod/yanlış tür reddi, eski rota türü okuma, revision/rol kontrolleri, grup türünün taslakta korunması.
- HTTP: yerel katalog ve grup üyelikleri, DTO tür/rol kontrolleri. Pilot ürünlerine test ürünü eklenmez.
- Görsel tarayıcı doğrulaması yapılmadı. İşlevsel test kullanıcı tarafından bir standart ürünün reçete penceresinde yapılabilir.

## Kullanıcı kabul geri bildirimi

8 Kasım 2026: Kullanıcı, yerel operasyon ve iş merkezi/grup seçimleri eklendikten sonra “testleri yaptım gayet iyi görünüyor” geri bildirimini verdi. Bu özellik için kullanıcı test geri bildirimi olumlu, aşama tamamlandı. Kullanıcının tek tek hangi senaryoları çalıştırdığı ayrıca bildirilmedi; otomatik test kapsamı yukarıdaki kayıttır. Bu kabul Mikro entegrasyonu, süre eşlemesi veya canlı yayın kabulü anlamına gelmez.
