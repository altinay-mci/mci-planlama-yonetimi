# M08 mamulünün Mikro'dan yerel test aktarımı

8 Kasım 2026. Kullanıcı 180747032080008 mamulünün reçete ve rotalarını süreleriyle aktarmayı istedi. Kaynak **MikroDesktop_SBACNC**, hedef **MciProductPilot**. Mikro yalnız SELECT ile okundu; API gönderimi veya Mikro'ya yazma yapılmadı.

## Aktarılan zincir

Mamul 180747032080008 → yarı mamul 7470-32080008 → Blank HL-BL-HSS-M08. Yerel mamul kimliği: ab9deb5b-6f9b-4a78-98d8-ffb56def43f6.

- Bir mamul için 1 yarı mamul, bir yarı mamul için 1 Blank.
- Blank ana hammadde B-S705-Ø8,7: 0,05168 kg = 51,68 g.
- Alternatif B-S705-Ø8,8: 0,05273009 kg = 52,73009 g.
- Mevcut arayüz modelinde aynı alternatif grup A içinde iki seçenek tutulur; ana malzeme varsayılandır. İkisi birlikte tüketilmez.
- Blank rotası K → HT → CG; yarı mamul FG → TG → KO → WS → Db → P; mamul M → Pc.
- Toplam üç rota, 11 operasyon; hazırlık/işlem süreleri kaynak rota satırlarından alındı.

Yerelde Blank, yarı mamul ve iki ham madde kartı zaten vardı. Yeni mamul oluşturuldu; mevcut iki ara kart ve hedef rotalar güncellendi. Mevcut aile/kısa kod ilişkisi korundu. Kaynak stok adları ve GUID'leri, reçete/safha/birim bilgileri, orijinal rota miktarları, süre kaynağı, boş iş merkezleri ve operasyon detayları mikroProductionSource metadata ve işlem geçmişinde saklandı. Kaynak hash: 47d1843242cdbadd182558749ab4f9243cf20302f66c5c525b58ebb0a5af5b1d.

CG değişken süresi 0, baz miktarı 0 kaynakta olduğu gibi arşivlendi. Yerel ekranda işlem değeri 0 ve **Blank taşlama süresi eksik** uyarısı görünür; gerçek taşlama süresi sıfır kabul edilmez. HT, M ve Pc için kaynak iş merkezi boş olduğundan merkez uydurulmadı. Bu boş değerlerin korunarak süre düzenlenmesine yalnız sunucuda doğrulanan aynı stok/operasyon kaynak kaydı için izin verilir; yeni yerel kayıtlar ve katalog dışı kodlarda kontroller sürer. Ekran aktarım kaynağını ve kaynak süre seçimini gösterir. Eksik iş merkezi bilgisi görünür; süre hesabı ile kaynak/merkez doğrulaması ayrı konulardır.

## Güvenlik ve koruma

İşlem öncesi COPY_ONLY/CHECKSUM yedek alındı ve Windows SQL hesabıyla RESTORE VERIFYONLY yapıldı; geri yükleme veya yetki genişletme yapılmadı. Yedek konumu .local/mikro-M08-import-backup.json içinde, işlem öncesi satır snapshotı .local/mikro-M08-import-before.json içindedir. Uygulama migration hesabının VERIFYONLY için master yetkisi olmadığı görüldüğünden mevcut Windows yetkisi kullanıldı; kullanıcı/parola izinleri değiştirilmedi.

Tüm yerel aktarım tek transaction ve uygulama yazma kilidi altında yapıldı. Hedef zincir dışındaki mevcut satırlar fingerprint ile karşılaştırıldı. Kaynak işlem betikleri allowlist ile yalnız bu mamule ve belirtilen iki ara karta bağlıdır. Uygulama SQL instance'ı MCIEXPRESS; Mikro kaynak varsayılan instance'dır. Bağlantılar karıştırılmadı. Eski deneme rota içerikleri işlem öncesi yedekte saklandı. O anki veritabanında bulunan diğer kayıtlar değiştirilmedi.

## Doğrulama ve deneme

1. Sayfayı yenileyin, Ürünler'de **180747032080008** arayın ve **Reçetelerini oluştur** düğmesini açın.
2. Ana/alternatif satırlarında 51,68 ve 52,73009 gramı kontrol edin.
3. Blank sekmesinde K/HT/CG ve CG eksik süre uyarısını kontrol edin. 200 adet için ara toplam 36200 saniye; bu tamamlanmış Blank üretim süresi değildir.
4. Yarı mamul sekmesinde altı operasyon görünür. 600 adet için 20100 hazırlık + 312000 işlem = 332100 saniye.
5. Mamul sekmesinde 50 adet girin: 1500 hazırlık + 2500 işlem = 4000 saniye. Miktar değişimi kayıt oluşturmaz.

Test aktarımı ayrı MciProductTest veritabanında yapılıp rollback edildi. Yerel pilot önizlemesi de rollback ile doğrulandı. Gerçek aktarımdan sonra HTTP üzerinden ürün, zincir, alternatifler, 11 operasyon, kaynak metadata ve süre hesapları doğrulandı. Aynı aktarım yeniden önizlendi: oluşturulan/değişen kayıt sayısı **0**, yeni sürüm üretilmedi. Kaynakta boş merkezler korunarak süre değiştirme ve katalog dışı merkez reddi ayrı SQL testinde doğrulandı. Genel SQL regresyonları, 23 frontend testi, derleme ve salt okunur HTTP testleri geçti. Tarayıcı üzerinden görsel doğrulama yapılmadı.

## Tekrar çalıştırma

scripts/inspect-mikro-m08-chain.ps1 kaynak veriyi yalnız okur. scripts/import-mikro-m08.mjs varsayılan olarak önizleyip rollback eder; --test ayrı test DB'yi kullanır ve rollback eder; --apply yedek aldıktan sonra yalnız hedef zinciri uygular. Kullanıcı yerel kartları sonradan düzenlediyse yeniden --apply bu hedef tanımları kaynakla değiştirebilir; rutin deneme için yalnız ekran kullanılmalıdır. scripts/verify-mikro-m08-import.mjs salt okunur son durum kontrolüdür.

Kanıtlar: .local/mikro-M08-import-result.json, .local/mikro-M08-import-http-check.json, .local/mikro-M08-import-preview.json. Orijinal reçete/rota kaynak anlamının gelecekteki geniş veri modeline taşınması ve gerçek Mikro API entegrasyonu ayrı aşamadır.
