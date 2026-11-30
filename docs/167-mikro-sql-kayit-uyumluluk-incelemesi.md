# Mikro doğrudan SQL kayıt uyumluluğu incelemesi

İnceleme: 28 Kasım 2026, 14:52 Türkiye saati. Hedef: mevcut `MikroDesktop_SBACNC_TEST` veritabanı. Yalnız SELECT kullanıldı; Mikro kayıtları, uygulama iş akışı ve bağlantı ayarları değiştirilmedi.

Sonraki düzeltme: Yeni iş emrinin malzeme durum başlangıcı 168 numaralı belgede tamamlandı ve test SQL'inde geri alınan işlemlerle doğrulandı. Aşağıdaki sayılar düzeltme öncesi incelemeye aittir; mevcut eksik iş emirleri değiştirilmedi.

## Sonuç

Ana iş emri tablolarındaki sütunlar tam gönderiliyor; ancak bu, Mikro'nun iş emriyle birlikte oluşturduğu tüm bağlı kayıtların tamam olduğu anlamına gelmiyor. **`ISEMRI_MALZEME_DURUMLARI` başlangıç kayıtlarının oluşturulmadığı ve bunun Mikro'nun plan–sevk raporunda satır eksikliğine yol açtığı doğrulandı.** Canlıya geçişten önce bu eksik giderilmeli.

## Kapsam ve kanıt

- Uygulama işareti taşıyan 22 açık/kapalı iş emri incelendi.
- Uygulama işareti taşımayan ve MCI numarasıyla başlamayan 137 karşılaştırma kaydı seçildi: planlananların tamamı olan 17 kayıt, son 60 aktif ve son 60 kapalı kayıt. Bu kayıtların Mikro ana program/sürüm/menü metadatası da incelendi: ana program 1, sürüm 17.07c; 230039, 230008 ve diğer Mikro menüleri.
- Toplam 159 iş emri, 318 malzeme planı, 385 operasyon planı, 363 malzeme durum satırı, 86 operasyon fişi, 205 stok hareketi, 91 üretim talebi ve 177 eşleme satırı okundu.
- Aynı ürüne ait dört uygulama–Mikro karşılaştırması bulundu. Üçü aynı aktif durumdaydı; miktarlar farklı olduğundan birebir satır eşitliği yerine bağlantılar ve tüketim oranları değerlendirildi.
- Şema, indeks, yabancı anahtar, tetikleyici, 19 iş emri bağlantı sütunu ve 95 ilgili SQL fonksiyon/prosedür/görünüm tanımı incelendi. Prosedürler çalıştırılmadı.
- Genel kullanıcı alanlarında ilgili `Record_uid` bağlantıları da tarandı.

Tekrarlanabilir araç: `node scripts/audit-mikro-sql-records.mjs`. Araç mevcut test veritabanına sabitlenmiştir; SQL yazma veya DDL çalıştırmaz. Özel ham veriler `.local/sql-record-audit/2026-11-28T11-52-47-124Z/` altında saklanmıştır ve Git kapsamı dışındadır. Önceki tarama aynı klasörün `2026-11-28T11-48-18-012Z` altındadır.

## 1. Doğrulanan eksik: iş emri malzeme durum tablosu

| Kaynak / iş emri durumu | İncelenen iş emri | Malzeme durum kaydı bulunan |
|---|---:|---:|
| Uygulama / planlanan | 1 | 0 |
| Uygulama / aktif | 14 | 0 |
| Uygulama / kapalı | 7 | 6 |
| Mikro karşılaştırması / planlanan | 17 | 17 |
| Mikro karşılaştırması / aktif | 60 | 60 |
| Mikro karşılaştırması / kapalı | 60 | 60 |

Planlanan 17 Mikro iş emrinde henüz stok veya operasyon hareketi bulunmadığı halde 34 malzeme durum satırı var. Bu 34 satırın tamamında `ish_planuretim`, çıktı malzeme planı miktarıyla; `ish_plan_sevkmiktar`, tüketim malzeme planı miktarıyla örtüşüyor.

Güncel `RequestJobSqlService.runConfirm` dört tabloya INSERT yapıyor: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`. Ayrıca talebin planlanan miktarını güncelliyor. **Malzeme durum tablosuna INSERT yok.** Plan değiştirme akışı yalnız mevcut durum satırlarını güncelliyor; eksik satırı oluşturmuyor.

Etki, Mikro'nun kendi `fn_IsEmriPlanSevkKarsilastirma` fonksiyonuna salt okunur SELECT ile doğrulandı:

| İş emri | Kaynak | Mikro raporunun döndürdüğü satır |
|---|---|---:|
| `MCI0000002 0001` | Uygulama, planlanan | 0 |
| `0000866 0001` | Mikro, planlanan | 2 |
| `MCI0000023 0001` | Uygulama, aktif | 0 |
| `0000846 0005` | Mikro, aktif | 2 |

Son iki kayıt aynı `HL-BL-HSS-M10` ürününe ait. Her ikisinde de çıktı ve tüketim malzeme planı bulunuyor. Mikro rapor fonksiyonu doğrudan `ISEMRI_MALZEME_DURUMLARI` tablosunu okuyor; uygulama kayıtlarında sıfır sonuç çıkmasının nedeni bu tablo satırlarının yokluğu.

İlgili maliyet güncelleme prosedürünün tanımında da bu tablo kullanılıyor. Bu, maliyet süreçleri için ayrıca doğrulama gerektirir; **maliyet hesabının yanlış sonuç verdiği bu incelemede çalıştırılarak kanıtlanmış değildir.**

## 2. Sütun kapsamı: eksik alan bulunmadı

| Tablo | SQL şemasındaki alan | Oluşturma modelindeki alan | Eksik / fazladan |
|---|---:|---:|---:|
| `ISEMIRLERI` | 74 | 74 | 0 / 0 |
| `URETIM_MALZEME_PLANLAMA` | 49 | 49 | 0 / 0 |
| `URETIM_ROTA_PLANLARI` | 58 | 58 | 0 / 0 |
| `SIPARIS_ESLEME` | 33 | 33 | 0 / 0 |
| **Toplam** | **214** | **214** | **0 / 0** |

Bu kontrol alan adlarını ve modelin kapsamını doğrular; her sıfır/boş değerin her iş senaryosunda doğru olduğunu tek başına kanıtlamaz. Güncel oluşturma kodu da şema alan sayısı/adları değişirse INSERT'i durduruyor.

## 3. Bağlantı ve miktar kontrolleri

İncelenen uygulama kayıtlarında aşağıdaki bağlantı kopuklukları bulunmadı:

- Talep GUID'si → iş emri → çıktı malzeme planı → `SIPARIS_ESLEME` bağlantısı.
- Operasyonların sonraki aşama zinciri.
- Malzeme planı aşamalarının mevcut operasyon aşamalarına bağlanması.
- Operasyon fişinin rota planı GUID bağlantısı.
- Rota planındaki tamamlanan/bozuk miktar toplamları ile bağlı fişlerin toplamı.

Ana tablolarda bu ilişkileri otomatik tamamlayan tetikleyici veya kontrolü devralan yabancı anahtar bulunmadı. Dolayısıyla ilişkilerin ve ek özet kayıtlarının eksiksiz kurulması uygulama akışında ayrıca doğrulanmalı.

## 4. Eski muhasebe değerleri: ayrı inceleme gerektiren fark

İş emrinin bağlı talebi ve güncel ürün/muhasebe parametreleri bulunabilen 91 kayıt karşılaştırıldı. 22 uygulama iş emrinin 19'u güncel 19 muhasebe alanı eşlemesiyle örtüşüyor. Şu üç eski iş emrinde 11'er alan farklı:

- `MCI0000001 0001`
- `MCI0000011 0001`
- `MCI0000012 0001`

Bu kayıtlar dolu eski hesaplar taşırken güncel tanımlar ilgili alanlarda boş değer üretiyor. Bu fark eski oluşturma davranışından veya sonradan değiştirilmiş tanımlardan kaynaklanabilir; kayıt anındaki parametre yedeği olmadan kesin neden söylenemez. Muhasebe alanları **otomatik boşaltılmamalı veya değiştirilmemeli**. Karşılaştırılabilen 69 Mikro kaydında güncel eşlemeye göre fark çıkmadı.

## 5. Zorunlu eksik olarak değerlendirilmemesi gereken farklar

- `ISEMIRLERI_USER` tablosunda `Statu` / `Aciklama` alanlarıyla yedi Mikro kaydı bulundu; tüm iş emirlerinde yok. Bunlar için ayrı bir iş kuralı belirtilmedikçe zorunlu başlangıç bağlantısı olduğu söylenemez.
- Bazı uygulama operasyonlarında iş merkezi boş. Grup üzerinden makine atamasını planlamaya bırakmak mevcut tasarımda bilinçli bir davranış; rastgele makine atayarak kapatılacak bir eksik değildir.
- Eski örneklerde boş operasyon açıklamaları görüldü. Güncel oluşturma modeli açıklamayı ürün rotasından alıyor; mevcut bütün eski kayıtlar güncel kodun çıktısı sayılmadı.
- `MCI_RECEIPT_EDIT_LOG` uygulamaya ait düzeltme günlüğüdür. Mikro'nun kendi oluşturduğu bir bağlantı tablosu yerine geçmez.

## 6. Düzeltme ve kabul ölçütleri

Öncelik, yeni iş emrinin oluşturulduğu **aynı SQL transaction'ı içinde** malzeme durum başlangıç satırlarını oluşturmak olmalı. Planlanan üretim ve tüketim miktarları Mikro örnekleriyle aynı mantıkta yazılmalı; gerçekleşmiş miktar ve maliyetler başka iş emrinden kopyalanmamalı. Aynı stok/fason anahtarına düşen satırlar ve tekrar deneme davranışı ayrıca ele alınmalı.

Kabul kontrolleri:

1. Yeni planlanan iş emrinde malzeme planı ve malzeme durum plan miktarları örtüşmeli.
2. Mikro'nun plan–sevk fonksiyonu, üretim başlamadan doğru plan satırlarını döndürmeli.
3. İş emri miktarı veya malzeme aşaması değişince ilgili özet plan miktarları da uyumlu kalmalı.
4. Hata/geri alma ve tekrar deneme senaryolarında kısmi veya çift kayıt kalmamalı.
5. Eski eksik iş emirleri için gerçekleşme ve maliyetleri koruyan ayrı bir onarım önizlemesi hazırlanmalı; topluca körlemesine kayıt eklenmemeli.
6. Mikro arayüzünden ve uygulamadan aynı örnek ürün/miktar için yeni iş emri oluşturularak önce/sonra tablo farkı alınmalı. Bu, sonraki kontrollü test aşamasıdır; bu incelemede kayıt oluşturulmadı.

## İncelemenin sınırı

Bu çalışma mevcut test veritabanı, güncel kod ve seçilen geçmiş kayıtlar üzerindeki salt okunur incelemedir. Master reçete, fason üretim ve otomatik alt iş emri zinciri gibi standart SQL oluşturma akışının dışındaki tüm Mikro senaryoları için uyumluluk garantisi vermez. Maliyet prosedürleri, yeni stok fişleri ve yeni iş emri açılışı çalıştırılmadı. Canlı Mikro sürümüne geçildiğinde şema ve iş davranışı yeniden doğrulanmalı.
