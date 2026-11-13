# MCI 1 — SQL planlanan iş emri pilotu

## Güncelleme: MCI 2 desteği

### Açılış tarihi düzeltmesi

Kullanıcı MCI0000002 0001 iş emrini oluşturdu. SQL kontrolünde planlanan durum 0 ve talepte planlanan miktar 50 doğrulandı. Node UTC zamanı SQL datetime alanına yazıldığından açılış 10.11.2026 22:54:48 olmuştu; Mikro'nun 11.11.2026 filtresi kaydı dışarıda bırakıyordu. Kayıt eşleşmesi ve eski tarih kontrol edilerek sadece bu iş emrinin açılışı 11.11.2026 01:54:48 olarak düzeltildi. Bağlı MCi kayıtlarının oluşturma zamanları da düzeltildi. Bundan sonra açılış/denetim zamanları SQL GETDATE() kaynağından alınır; talep/plan tarihleri değiştirilmez. Önceki kayıt yerel audit dosyasına alındı. Tarih aralığına SQL üzerinden girdiği doğrulandı; Mikro ekranında görsel doğrulama yapılmadı.

MCI 2 (8A6208BC-B528-45BB-BB57-57A97D3868D4), 180747132050005 ürününden 50 adet için ayrıca incelendi. Aynı ürünün 0000656 0112 iş emri referansı kullanıldı. 7470-32050005 yarı mamul tüketimi 1:1. Kullanıcı çıktı deposunun 3 · Sarf Malzeme kalacağını açıkça belirtti; tüketim deposu örnekteki 1 olarak önizlemede gösterilir.

Markalama: 300 + 40 × adet; Paketleme: 1200 + 10 × adet. Referans iş emrindeki 140 adet için 5900 ve 2600 saniye değerleri bu hesabı doğruluyor. Mikro örneği süreleri RtP_PlanlananSure alanında hazırlık dahil tutuyor ve RtP_PlanlananSetupSuresi=0. Yeni 50 adetlik planda sırasıyla 2300 ve 1700 saniye yazılması transaction içinde okunarak test edildi ve geri alındı. Tarihler, talep tarihinden başlayarak sıralı toplam süreyle hesaplanır; vardiya/makine kapasite çizelgelemesi değildir.

MCI 2 için bağımsız kaynak parmak izi ve MCI0000002 0001 kodu kullanılır. Servis istek başına bağımsız profil oluşturur; eşzamanlı talepler birbirinin ürün/UID bilgisini değiştiremez. Düğme açık MCI taleplerinde görünür, doğrulanmamış talep backend tarafından açıklamayla reddedilir. Bu hâlâ yalnız incelenen MCI 1 ve MCI 2 pilotudur; genel aktarım değildir. MCI 2 için kalıcı iş emri oluşturulmadı; Planlama onayı bekler. Web/API derlemesi, MCI 1 rollback/rol/hata testleri ve MCI 2 miktar/süre rollback testi başarılı; çalışan HTTP önizleme doğrulandı.

11.11.2026

## Kapsam ve kullanım

Üretim talep fişi ekranında **2 · Planlanan iş emri** seçilir. MCI 1 satırında **Planlanan iş emrini önizle**, ardından **Planlama onayı · Planlanan iş emri oluştur** kullanılır. Onay, mevcut talebin tamamını aktarır. Aktifleştirme bu çalışmanın kapsamında değildir.

Bu ilk SQL uygulaması yalnız doğrulanan MCI 1 satırı ve 180747132180002,5 ürünü içindir. Genel ürünler, kısmi talepler, değişen reçete/rota kuralları ve farklı süre hesaplama tipleri için etkin değildir. İncelenen kaynakların iş alanları parmak iziyle sabitlenmiştir; değişiklik olursa yeniden inceleme gerekir. Bu, Mikro 230039 menüsünün tüm işlevlerinin yerine geçtiği iddiasını taşımaz.

## İncelenen gerçek örnekler

- Aynı ürün: 001130 003 iş emri; iki malzeme satırı, Markalama ve Paketleme rota planları, muhasebe grubu 003.
- Talep dönüşüm örneği: 0000865 0001; bağlantı tipi 2, talep UID bağlantısı; SIPARIS_ESLEME talep tipi 5, temin tipi 3 ve çıktı malzeme planı UID eşlemesi.
- Talep tetikleyicisi SIPARISLER_OZET tablosunu günceller; devre dışı bırakılmaz veya elle ikinci kez güncellenmez.

## MCI 1 önizlemesi

- 25 adet mamul, iş emri kodu MCI0000001 0001; durum 0 (planlanmış).
- 25 adet 7470-32180002,5 yarı mamul tüketimi.
- Çıktı deposu 5 (talep fişinden); tüketim deposu 1 (aynı ürünün incelenen Mikro örneğinden).
- Markalama ve Paketleme süreleri 0, iş merkezleri boş. Önizlemede eksik olarak belirtilir, uydurma süre/merkez atanmaz.
- Yarı mamul üretimi için başka iş emri otomatik açılmaz.

## İşlem güvenliği

Sadece 192.168.1.184 / MikroDesktop_SBACNC_TEST; Planlama rolü kontrolü. DPAPI korumalı SQL parolası. SQL parametreleri kullanılır. 10 dakikalık önizleme, kaynak parmak izi, SERIALIZABLE işlem, uygulama kilidi ve talep satır kilidi. İş emri numarası çakışırsa durur. Kaynak görüntüsü Git dışı yerel denetim dosyasına alınır.

Tek transaction: ISEMIRLERI, URETIM_MALZEME_PLANLAMA, URETIM_ROTA_PLANLARI, SIPARIS_ESLEME eklenir; URETIM_TALEPLERI planlanan miktarı güncellenir. Sonuç okunarak doğrulanmadan commit yapılmaz. Hata halinde tümü rollback edilir. Aynı talepte doğrulanmış MCi iş emri varsa tekrar oluşturulmaz; mevcut sonuç döner. Tarih ve tamamlanma alanları eski iş emrinden taşınmaz; yeni plan ve sıfır gerçekleşme olarak hazırlanır.

## Doğrulama sonucu

- API ve web derlemeleri başarılı.
- Gerçek test veritabanında tüm kayıtlar oluşturulup doğrulandı, **rollback edildi**.
- Dördüncü eklemeden sonra yapay hata verilerek kısmi işlem geri alındı; iş emri/malzeme/rota/eşleme sayıları 0, talepte planlanan miktar 0 olarak tekrar okundu.
- Ar-Ge rolü reddedildi.
- API yeniden başlatıldı. Çalışan HTTP job-preview uç noktası MCI 1 için 25 adetlik önizlemeyi döndürdü.
- Tarayıcı görsel kontrolü yapılmadı. Kalıcı iş emri oluşturulmadı; kullanıcı ekrandaki Planlama onayıyla oluşturabilir.

Test: `node scripts/test-request-job-sql.mjs`. Bu test MCI 1 henüz planlanmamışken kullanılır; kalıcı iş emri oluşturulduktan sonra aynı test tekrar çalıştırılmamalıdır.
