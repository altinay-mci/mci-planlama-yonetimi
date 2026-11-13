# Eksik teknik bilgilerin Excel’den tamamlanması ve yeni ürün çıktısı

10 Kasım 2026 — Uygulandı.

## Kaynak ayrımı

Kullanıcının son açıklamasına göre mevcut ürün/PDM kaynağı Mikro’dur. Bu çalışma mevcut ürünleri topluca yeniden yüklemez. Yeni ürünler yazılımda oluşturulur ve toplu Excel çıktısı alınır. Excel’den geri yükleme burada yalnız mevcut ürünlerin boş teknik ölçülerini tamamlar. Excel’den yeni ürün açma bu kapsamda uygulanmadı.

## Eksik teknik bilgileri yükleme

1. Ar-Ge çalışma alanına geçin ve Ürünler / Eksik bilgiler listesindeki **Eksik bilgileri yükle** düğmesine basın.
2. **Eksik ürün şablonunu indir** ile sistemdeki eksik ölçülü ürünleri alın. Mevcut genel Excel dışa aktarımı da kullanılabilir.
3. Üretim kodlarını koruyarak boş ölçüleri doldurun. mm birimi, pozitif sayı, ondalık virgül veya nokta kabul edilir. Formüller yerine değerler kullanılmalıdır.
4. Dosyayı seçip **Önizle** düğmesine basın. Hazır / Değişmeyecek / Hata satırları ve doldurulacak alanlar gösterilir. Yalnız hatalar filtresi ve 50 satırlık sayfalama bulunur.
5. Hatalar giderildikten sonra **Önizlenen ürünleri güncelle** ile uygulayın.

Eşleştirme yalnız güncel üretim koduyla yapılır. L1, L2, L3, P, DK, D2 ve SW alanları desteklenir. Dolu alanlar dosyada farklı değer olsa da korunur. Boş hücreler işlem yapmaz. Diğer sütunlar ürün özelliklerini/kodunu/adını değiştirmez. Sistem dışında kod veya dosya içinde tekrar eden kod hata oluşturur. Tüm dosya hatasız olmalıdır; kısmi uygulama yapılmaz.

İlk görünür sayfa okunur, ilk satır başlıktır. Üretim Kodu / Ürün Kodu / code ve teknik alanın kısa anahtarı veya uygulama çıktısındaki başlığı tanınır. .xlsx, en fazla 4 MB, 20.000 veri satırı ve 200 sütun desteklenir. Arşiv içeriği boyut sınırı vardır. Önizleme satırları 50’şer gösterilir. Büyük dosyalarda işlem süresi artabilir.

Teknik ölçü yazma yetkisi Ar-Ge’dedir. Planlama düğmesi açıklamayla pasiftir. Önizleme veri yazmaz. Uygulamada aynı yazma kilidi, tek SQL transaction, ürün revizyonları ve dosya/önizleme özeti kontrol edilir. Önizlemeden sonra ürün değişirse işlem reddedilir. Aynı istek anahtarıyla tekrar gönderim önceki sonucu döndürür. Alan değişiklikleri, dosya adı/özeti ve Excel satırı denetim kaydında tutulur; dosyanın kendisi saklanmaz.

## Yeni ürünleri toplu Excel’e aktarma

Toplu ürün oluşturma tamamlanınca ürün listesinde **Son işlemde N yeni ürün oluşturuldu** alanı ve **Bu ürünleri Excel’e aktar** düğmesi görünür. Çıktı yalnız o oluşturma işleminin ürünlerini içerir; liste üzerindeki diğer arama/filtreleri kullanmaz. Bu kısayol sayfa yenilenene kadar mevcut uygulama oturumunda korunur. Genel **Excel’e aktar** düğmesi ise her zamanki gibi etkin filtreye uyan tüm ürünleri verir; yalnız ekranda görülen 20 satırla sınırlı değildir.

Ürün oluşturma sonucu GenerationBatch kaydıyla eşlenir. batchId filtre parametresi, dışa aktarımda ilgili kaydın ürün kimliklerini seçer. Excel teknik yükleme işlemleri de idempotency için aynı kayıt altyapısını farklı payload özetiyle kullanır; bunlar ürün oluşturma listesi gibi değerlendirilmez.

## Doğrulama

- TypeScript ve üretim derlemesi geçti.
- İzole MciProductTest üzerinde gerçek SQL testleri geçti: dolu alanın korunması, virgüllü sayı, formül/negatif değer reddi, bilinmeyen/tekrarlı kod, tüm dosya blokajı, revizyon değişikliği, tekrar gönderim, rol koruması ve batch ürün filtresi.
- Teknik alanlar dışındaki ürün verileri, kod/ad, ürün sayısı ve rota verilerinin korunması test edildi.
- Gerçek HTTP şablonu ExcelJS ile yeniden okundu. 100 KB’tan büyük dosya yükleme önizlemesi, yanlış rol 403, geçersiz dosya 400 ve batch filtresi doğrulandı. JSON istek sınırı base64 yükleme için 8 MB olarak ayarlandı.
- 40 arayüz/model testi ve LAN HTTPS/oturum/yetki/CSRF kontrolleri geçti.
- Pilot ürüne teknik veri yüklenmedi; Mikro’ya yazılmadı. Tarayıcı görsel doğrulaması yapılmadı.

Açık tarayıcıda Ctrl+F5 yapın. Mevcut Mikro ürünlerinin toplu aktarımı için kaynak eşlemesi/önizleme ayrı bir sonraki çalışma olarak kalır.
