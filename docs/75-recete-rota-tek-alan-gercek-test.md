# Mikro test firmasında reçete ve rota alan güncelleme denemesi

12 Kasım 2026

Hedef: MikroDesktop_SBACNC_TEST, 192.168.1.184. Canlı firmaya yazılmadı.
Önceki ad testinin ürünü 180658233080514-ICA yerel reçete zinciriyle eşleşmediği için değiştirilmedi. Deneme için zinciri tam eşleşen 180447031080012 seçildi. Bağlı Blank HL-BL-HSS-M12; bu Blank birden fazla üründe kullanılabilir. Geçici değişiklikler geri yüklendi.

## Uygulama düzeltmeleri

- İthal reçete/rota için açık alan değişiklikleri kaydetme sırasında izlenir. Satır numarası orijinal Mikro satırından alınır.
- İthal kayıtların aktarımı patchOnly kullanır. Yalnız değiştirilen alan ve satır kimliği gönderilir; diğer kaynak satırlar silinmez veya varsayılan değerlerle yenilenmez.
- Aynı alanın özgün değerine geri dönülmesi de açık düzenleme olarak tutulur ve Mikro’da farklıysa gönderilir.
- Değişmeyen satırlar için güncelleme çağrısı yapılmaz. Kaynak satır yoksa çatışma gösterilir, yeni satır oluşturulmaz.
- İthal reçetede yalnız miktar düzenlemesi bu eşlemeyle desteklenir. Bileşen, alternatif ve satır sayısı değişimi doğrulanmadan engellenir. İthal rotada satır ekleme/silme için eşleme eksikse engellenir.
- Önceden düzenlenmiş ithal kayıtta alan değişikliği izi yoksa belirsiz alanlar otomatik gönderilmez.

## Gerçek deneme

1. Başlangıçta tam aktarım önizlemesinde fark olmadığı doğrulandı.
2. Blank ham madde reçetesi tüketimi 0,12897401 kg/adet → 0,12997401 kg/adet (1 gram artış) yapıldı.
3. Uygulamanın kaydetme, önizleme ve aktarım uçlarıyla test Mikro’ya gönderildi. Yalnız URUN_RECETELERI.rec_tuketim_miktar iş alanı değişti.
4. Özgün tüketim değeri uygulama ve Mikro’da geri yüklendi.
5. Mamulün ilk operasyonunda işlem süresi 0 → 1 saniye yapıldı. Yalnız URUN_ROTALARI.URt_DegiskenOperasyonSuresi iş alanı değişti. Süre kaynağı modu ve diğer rota ayarları değiştirilmedi; test iş emri açılmadı.
6. Süre uygulama ve Mikro’da 0 saniyeye geri döndürüldü.
7. Mamul, Blank ve yarı mamule ait STOKLAR, STOKLAR_USER, URUNLER, URUN_RECETELERI ve URUN_ROTALARI bütün satırları karşılaştırıldı. Eklenen/silinen satır veya kimlik değişimi yok. Son iş alanı fark listesi boş. Mikro işlem tarihi/kullanıcı metadata alanları hariç tutuldu. Yerel revizyonlar ve değişiklik geçmişi korundu.

Kanıt: .local/production-update-test/report.json; before.json, recipe-after.json, route-after.json, restored.json, local-before.json. Dosyalar iş verisi içerdiği için yalnız yerelde tutulur.

## Kontroller

API build, test-imported-production-patch.mjs ve test-mikro-transfer.mjs geçti. Kısmi aktarım, başka satırları silmeme, kayıp kaynak satır, aynı işlemi tekrar etme ve özgün değere geri dönme kontrolleri geçti. Gerçek aktarımda SQL yalnız okuma/karşılaştırma için kullanıldı; tüm yazımlar uygulama ve Mikro API akışından yapıldı.
