# Üretim fişi akışı: gerçek test ve Mikro karşılaştırması

Sonraki kullanıcı açıklaması: Operasyon tamamlama ile ürün giriş/çıkış fişleri ayrı iş akışlarıdır. Dolayısıyla operasyon fişinin stok hareketi oluşturmaması tek başına eksik kayıt veya Mikro API hatası değildir. Aşağıdaki sonuçlar deneme anındaki gözlemleri ve uygulamanın o sıradaki birleşik kapatma varsayımını kaydeder. Birleşik kapatma akışının bu ayrı süreçlere uyarlanması kullanıcı kararıyla sonraya bırakıldı; bu rapor stok hareketini otomatik oluşturma talimatı değildir.

28 Kasım 2026. Hedef `192.168.1.184 / MikroDesktop_SBACNC_TEST`, API firması `SBACNC_TEST`. Kullanıcının talebiyle ayrı yeni deneme talepleri ve iş emirleri kullanıldı. Eski kayıtlara müdahale edilmedi. GitHub'a gönderilmedi. Ürün ve ana reçete/rota değiştirilmedi.

**Sonuç: test başarılı sayılmadı. Operasyon tamamlama fişi oluşuyor; üretim stok girişi, malzeme çıkışı ve gerçekleşen malzeme durumları oluşmuyor. Uygulama stok doğrulamasında duruyor ve iş emrini kapatmıyor.**

## Deneme kayıtları

| Deneme | İş emri | Talep | Ürün | Miktar | Son durum |
|---|---|---|---|---:|---|
| İki operasyonlu API davranışı | `MCA845F94E1E61BB9ED45C08` | `MCITST 1` | `180748333180105` | 3 | Aktif, iki operasyon tamamlandı, stok hareketi yok |
| Uygulamanın gerçek kapatma akışı | `MC7C219B4A0DDABB4EA4EF4A` | `MCITST 2` | `180748333180105` | 2 | Aktif, tek operasyon fişi var, kapatma reddedildi |

Bu kayıtlar inceleme için bırakıldı. Üretim bildirimi tekrar gönderilmedi; otomatik düzeltme veya silme yapılmadı. Önceki 20 adetlik deneme iş emri kullanılmadı; o kayıt daha önce silinmişti.

İlk denemede Mikro'daki M → Pc rotası korundu. M operasyonuna ait rota GUID'i, aşama 1, merkez PKT-01 ve 3 adet tek satır olarak `OperasyonTamamlamaFisKaydetV2` ile gönderildi. Mikro iki rota için de üçer adet tamamlama satırı oluşturdu (M ve Pc); stok hareketi oluşturmadı. Bu nedenle ikinci bir operasyon bildirimi yapılmadı. Uygulamanın `closePreview` kontrolü, son operasyon 3 / stok girişi 0 farkını yakaladı ve kapatmayı engelledi. Tek operasyon isteğinin iki rota satırına genişlemesi gözlemdir; bunun kesin nedeninin aşama alanı, servis sürümü veya Mikro ayarı olduğu henüz kanıtlanmadı.

İkinci denemede yalnız yeni iş emrinin rota planı `planChangePreview/Confirm` ile tek Pc operasyonuna indirildi; ana ürün rotasına dokunulmadı. Miktar 2, merkez PKT-01, hazırlık 1.200 saniye, işlem 10 saniye/adet korundu. Talep akışından aktifleştirildi. Gerçek `PlanningJobsService.closePreview(job,2)` ve `confirm` çalıştırıldı. API bir Pc fişi oluşturdu; 2 adet tamamlandı, rota bağlantısı ve toplamı doğru, hazırlık 1.200 / işlem 20 saniye. Stok girişi/çıkışı oluşmadı. Servis şu hatayla durdu:

> Üretim fişi/stok girişi doğrulanamadı; iş emri kapatılmadı.

İş emri aktif (1) kaldı; onay `uncertain` durumunda saklandı. Aynı onayın tekrar çalıştırılması reddedildi; önce/sonra tüm deneme kayıtları karşılaştırıldı ve mükerrer fiş oluşmadı.

## Karşılaştırma kayıtları ve alanlar

İki ayrı eski Mikro kaydı salt okunur incelendi:

- `0000368 0004`: aynı ürün `180748333180105`, M ve Pc operasyonları, 50 adet. Operasyon satırlarının 78 alanı, stok hareketlerinin 148 alanlı yapısı ve malzeme durumlarının 57 alanı karşılaştırıldı. Bu eski iş emrinin stok hareketleri fason cinsi 8 ve kaplama maliyetleri içeriyor; bunu normal üretim cinsi 7 ile aynı belge olarak kabul etmedik.
- `001517 001`: gerçek üretim cinsi 7 örneği, `180747032080003`, 2 adet. Mamul girişi 2 ve `7470-32080003` yarı mamul çıkışı 2; gerçekleşen malzeme durumu üretim/sevk 2. Bu kayıtta operasyon tamamlama satırı yok. Operasyon fişi ve üretim stok fişinin ayrı kayıt grupları olduğunu gösteren karşılaştırmadır; ürünler farklı olduğundan kod, depo ve muhasebe değerleri doğrudan kopyalanmadı.

| Kontrol | Eski üretim örneği | Yeni 2 adetlik deneme |
|---|---|---|
| Stok mamul girişi | 2 adet | Yok |
| Stok yarı mamul çıkışı | 2 adet | Yok |
| Malzeme durumu gerçekleşen üretim | 2 | 0 |
| Malzeme durumu gerçekleşen sevk | 2 | 0 |
| Mikro raporunda gerçekleşen üretim | 2 | 0 |
| Mikro raporunda karşılanmamış üretim | 0 | 2 |
| Mikro raporunda karşılanmamış malzeme | 0 | 2 |

Yeni operasyon fişinin rota GUID'i, ürün, aşama, operasyon ve iş merkezi bağlantıları mevcut. Rota tamamlanan miktarı fiş toplamıyla eşleşiyor. Adet ve ek birim miktarları, süreler, sıfır fire/maliyetler ve durum alanları okundu. Kimlik, belge serisi, tarih ve miktar farkları beklenen test farklarıdır. İki operasyonlu testte süreler hazırlık+işlem toplamı, ikinci testte hazırlık ve işlem ayrı alanlarda doğru hesaplandı.

`STOK_HAREKETLERI_EK` (91 alan), çalışan/hata/gecikme alt tabloları, `ISEMRI_STOK_TUKETIMLERI`, `ISEMRI_STATUS_LISTESI` ve stok USER bağlantıları da incelendi. Karşılaştırılan örneklerde ilgili ek satırlar bulunmadığından bunların yokluğu tek başına eksik zorunlu bağlantı olarak işaretlenmedi. Çalışan/hata/gecikme bilgisi gönderilmedi; bu senaryolar test kapsamına dahil değil.

## Bulgular

1. **Üretim stok hareketi eksik.** Kapatma akışındaki tek `OperasyonTamamlamaFisKaydetV2` çağrısı bu test ortamında üretim girişi/tüketim çıkışı üretmiyor. Son operasyonun `Op_UrunGirisOlustur=1` olması tek başına yeterli olmadı. Üretim fişi için gereken ayrı Mikro işlemi/parametreleri doğrulanmalı; stok, depo, maliyet veya muhasebe alanları varsayılarak SQL'den tamamlanmamalı.
2. **Malzeme durumları plan düzeyinde kalıyor.** Plan satırları mevcut ve doğru; üretim/sevk gerçekleşenleri sıfır. Eksik olan plan kaydı değil, stok üretim bildirimiyle birlikte oluşması gereken gerçekleşen kayıt zinciri.
3. **Tek operasyon gönderimi iki operasyona genişledi.** M bildirimiyle Pc de tamamlandı. Genel operasyon bildirimi yapılmadan önce bu API davranışı netleştirilmeli; tekrar gönderim çift tamamlama riski taşır.
4. **Kapatma koruması çalışıyor.** Stok girişi doğrulanmadığında durum 2 yapılmadı; belirsiz onay tekrar yazmadı. Ancak API'deki fiş kayıtları kalıcıdır; bu çok adımlı akış tek SQL transaction olarak geri alınmıyor. Operasyon %100 görünürken stok üretimi sıfır kalabilir.
5. **Belge türü kapsamı:** uygulamanın tamamlanan üretim hesabı `sth_cins=7` üzerinden. Eski fason cinsi 8 hareketleri ayrıca ele alınmadan normal üretim kabul edilmemeli. Bu rapor fason üretimin tam uygunluğunu onaylamaz.

Yerel Mikro OpenAPI örneği incelendi: `.local/mikro-api-openapi.json`, `OperasyonTamamlamaFisKaydetV2`. Bu örnek tek başına eksik stok üretim işleminin ne olduğunu kanıtlamıyor. Kesin desteklenmiş parametre/işlem doğrulanmadan yeni bir yazma yöntemi uygulanmadı. Uygulamanın iş mantığı değiştirilmedi.

## Eski kayıtların korunması ve kanıtlar

Yeni talepler/iş emirleri oluşturulurken 12 tablonun eski kayıt sayıları ve GUID sıralı SHA-256 özetleri değişmedi. Her fiş denemesinde kapsam 18 tabloya genişletildi; yalnız o denemenin kesin GUID'leri dışarıda bırakıldı. Önce/sonra sayı ve özetler 18 tabloda eşit kaldı. İkinci deneme sırasında ilk denemenin kayıtları da koruma kapsamındaydı.

Tablolar: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`, `STOK_HAREKETLERI_EK`, `URETIM_OPERASYON_HATALARI`, `URETIM_OPERASYON_GECIKMELERI`, `URETIM_OPERASYON_CALISANLARI`, `ISEMRI_STOK_TUKETIMLERI`, `ISEMRI_STATUS_LISTESI`.

Özel kanıt klasörleri:

- `.local/sql-record-audit/receipt-fixture-1795868764807/`
- `.local/sql-record-audit/production-receipt-1795868864493/`
- `.local/sql-record-audit/receipt-close-fixture-1795868960640/`
- `.local/sql-record-audit/production-receipt-close-1795869024634/`

Klasörlerde ham kayıtlar, payload/önizleme, hata, alan karşılaştırmaları ve önce/sonra özetleri bulunuyor. Mevcut test araçları kayda özel ve başlangıç durumunu doğrulayan korumalar içerir; oluşturma araçları tekrar çalıştırılırsa yeni deneme açar. Otomatik tekrar yapılmamalı.

Doğrulama testleri `node scripts/test-planning-jobs.mjs` ve `node scripts/test-close-current-job.mjs` geçti. Bunlar taklit Mikro ile koruma testleridir; gerçek ortamda bulunan stok zinciri eksikliğini giderdikleri anlamına gelmez.
