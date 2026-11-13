# Mikro test firmasında toplu alan güncelleme testi

12 Kasım 2026

## Kapsam

Hedef 192.168.1.184 / MikroDesktop_SBACNC_TEST. Canlı firmaya yazılmadı. Yazımlar uygulama PATCH, reçete/rota kaydetme ve toplu Mikro aktarım uçlarıyla yapıldı; SQL yalnız karşılaştırma için okundu.

Seçilen mamuller:
- 180447031080012
- 180447031080016
- 180447131080012

İlk ve üçüncü mamul HL-BL-HSS-M12 Blank kartını paylaşır; ikinci mamul HL-BL-HSS-M16 kartına bağlıdır. Ortak Blank reçetesi bir kere düzenlendi ve bir kere aktarıldı.

## Gidiş testi

Başlangıç toplu önizlemesinde gönderilecek fark yoktu. Üç mamulün Türkçe adlarına geçici TOPLU test eki verildi. Üç mamulün ilk rota işlem süresi sırasıyla 1, 2 ve 3 saniye artırıldı. İki farklı Blank reçetesindeki ham madde tüketimi sırasıyla 1 ve 2 gram artırıldı.

Tek önizleme ve tek başlatma çağrısıyla toplu aktarım yapıldı. Önizleme yalnız beklenen 8 alan farkını içerdi. Mikro geri okumasında:
- 3 adet STOKLAR.sto_isim
- 2 adet URUN_RECETELERI.rec_tuketim_miktar
- 3 adet URUN_ROTALARI.URt_DegiskenOperasyonSuresi

değiştiği doğrulandı. Diğer iş alanları, satır sayıları ve kimlikleri aynı kaldı. Mikro işlem tarihi/kullanıcısı gibi kayıt metadata alanları ayrıca değerlendirme dışında tutuldu.

Mamul, yarı mamul, Blank ve ham madde kartlarına ait STOKLAR, STOKLAR_USER, URUNLER, URUN_RECETELERI, URUN_ROTALARI satırları karşılaştırıldı. Seçilmeyen kontrol mamulü 180747031080012 de karşılaştırmaya dahil edildi. Ortak Blank değişikliğinin bu Blank'e bağlı diğer mamullerde de geçici olarak görünmesi veri ilişkisi gereğidir; mamullerin kendi kartları/rotaları değiştirilmedi.

Tekrar önizlemede fark yoktu; aynı kayıtların tekrar oluşturulması/güncellenmesi gerekmiyordu.

## Geri dönüş

Özgün ad, reçete tüketimi ve rota süresi değerleri yerelde geri kaydedildi. Ayrı tek toplu aktarım ile Mikro'da geri yüklendi. Son iş alanı fark listesi boş; tüm kaynak satır kimlikleri aynı. Yerel revizyonlar ve değişiklik geçmişi korundu.

Aktarım kaydı: cf0bdb82-9423-4ce8-954e-a1197d866a25
Geri yükleme kaydı: b9442a8a-f2d1-489c-bf28-f92bf34e4a13

Kanıt: .local/bulk-update-test/report.json, before.json, after.json, restored.json, preview.json, local-before.json. Kaynak iş verileri içerdiği için bu dosyalar yerelde tutulur.

Doğrulama sonucu: verified=true, restored=true, repeatNoChanges=true, finalChanges=[]. Bu test için uygulama kodunda ek değişiklik gerekmedi.
