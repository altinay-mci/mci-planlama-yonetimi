# PDM aktarımı ve kontrol raporu

> 8 Kasım — kullanıcı isteğiyle Excel’den aktarılan 12.757 PDM ürünü kaldırıldı. İşlem öncesinde COPY_ONLY/CHECKSUM SQL yedeği alındı ve RESTORE VERIFYONLY WITH CHECKSUM doğrulaması geçti. Sonradan oluşturulmuş ürün tespit edilmedi; kalan ürün sayısı 0. PDM ürünlerine ait 1 mamul reçetesi ve 1 bağlantı kaldırıldı; mamul rotası yoktu. Ortak ProductionCard kayıtları, ortak kart reçeteleri/rotaları, algoritmalar, aile kısa kod tahsisleri ve audit geçmişi korundu; önce/sonra içerik parmak izleri eşleşti. Kaynak Excel ve Mikro test veritabanı değiştirilmedi. Silme kaydı PDM_PRODUCTS_DELETED; sonuç/yedek/ürün anlık görüntüsü .local altında kayıtlıdır. Aşağıdaki aktarım sayıları tarihsel kayıttır.

8 Kasım 2026. Kullanıcı “Şimdi PDM'deki ürünleri sisteme yükleyelim; farklı article kodda aynı kısa isim kodunu kullanan ürünleri de gösterelim” diyerek aktarımı başlattı. Önceki aktarımı erteleme kararı bu istekle değişti.

## Gerçek aktarım sonucu

- Kaynak: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx`.
- SHA-256: `39c9c8423e49bae0fc5bd6fb999aad4112e7d0d70a4c4819a136f57e05d73b6a`; önceki analiz ve aktarım sonrası aynı. Kaynak değiştirilmedi veya yeniden hesaplatılmadı.
- **12.757 ürün**, tümü standart türünde kaynak kodlarıyla aktarıldı. 3 soğutma açıklama satırı ürün sayılmadı.
- Aktarım öncesi SQL `COPY_ONLY,CHECKSUM` yedeği alındı: `C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\Backup\MciProductPilot-before-pdm-1794128534905.bak`. Komut başarılı; geri yükleme testi yapılmış sayılmaz.
- Tek transaction ve uygulamanın yazma kilidi kullanıldı. Başka projeye ait DB'ye yazmayı engellemek için workspace sahipliği kontrol edildi. Aynı kaynak hash'iyle tekrar çalıştırma ürünleri yeniden eklemez; tekrar denemesi doğrulandı.

| Kaynak sayfa | Ürün |
| --- | ---: |
| M MF Mak. Klv | 10.638 |
| Ovalama Kılavuz | 1.965 |
| UNF | 48 |
| BSP | 24 |
| UNC | 62 |
| UNJF | 20 |
| Toplam | 12.757 |

Üretim, article, kısa isim, çap ve sipariş kodları ile kaynak Türkçe/İngilizce adları aynen korundu; sıfırla başlayan `0980` gibi kodlara yeni kod kuralları uygulanmadı. Her ürünün kaynak sayfa/satırı, 41 ham alanı ve kayıtlı formül metinleri JSON içinde korunur. Ayrıntı ekranındaki **PDM kaynak kaydı** bölümü 41 alanı açar. Excel dışa aktarımı kaynak sınıflandırmalarını korur ve güncel kod/ad/teknik ölçülerini kullanır.

Tek önceden onaylanmış veri düzeltmesi: UNF 3/4-16 için AC11/AC23/AC35/AC47 fiziksel P değeri 1.588 yerine **1.587** yapıldı. Ham kaynak değerleri saklandı ve 4 kayıt için not düşüldü. Bir üründe Türkçe/İngilizce kaynak adı boş; boşlar tahmin edilmedi ve raporda belirtildi. Bilinen diğer kaynak adlandırma içerikleri otomatik düzeltilmedi.

## Uygulamadaki kontrol raporu

Sol menü → **PDM kontrol raporu**. Rapor mevcut ürünlerden yeniden hesaplanır; raporun yenileme düğmesi vardır. Üretim koduna tıklamak ilgili ürünü açar.

| Ortak kısa isim kodu | Farklı article kodları | Ürün |
| --- | --- | ---: |
| 6060 | 66332225, 66332325 | 10 |
| 6061 | 64333225, 64333325 | 10 |

- **Farklı article’da aynı kısa kod:** 2 grup / 20 ürün.
- **Aynı article’da farklı kısa kodlar:** 10 aile / 104 ürün.
- Toplam **124 ayrı ürün** kontrol için görünür. Ayrıntılı tarihsel satır dökümü 06 numaralı belgeyle uyumlu.
- Hangi kısa kodun doğru olduğu seçilmedi; birleştirme/yeniden kodlama yapılmadı. Bu sürüm kontrol için gösterir; kullanıcıyla sonraki tek tek düzeltme işlemi ayrıca yürütülecek.

## Model ve yeni ürün davranışı

- `PdmIdentity1794000002000`: Product.identityKey sütunu ve indeks eklendi. Mevcut ürünlerin iş kimliği geriye dolduruldu. Aktarım satırının tekilliği ile yeni ürünlerin kodlama özelliklerinden iş kimliği ayrıldı; yeni ürün kontrolü aktarılan ürünleri de bulur. Bu kaynaktaki tam kodlama kimlikleri tekil çıktı; ön analizdeki 18-alan aday eşitlikleri otomatik birleştirmeye yol açmadı.
- Her diş sistemi için pasif, yalnız kaynak amaçlı algoritma tanımı oluşturuldu. Bu tanımlar Planlama'nın normal yeni ürün algoritmaları yerine aktif edilemez. Tarihsel seçenekler yeni kodlama kurallarıyla yeniden üretilmedi.
- Çelişkisiz PDM ailelerinin kısa kodları aileye bağlandı. Çelişkili 14 ailenin otomatik tekil kısa kod tahsisi boş bırakıldı; asıl eski kısa kod her ürün üzerinde aynen tutulur. Kaynaktaki kısa kodlardan biri çoğunlukla seçilmedi.
- Ürün içermeyen önceki deneme ailelerinin tahsisleri PDM ile uzlaştırıldı. Yeni rastgele tahsis, ürünlerde saklanan tüm eski kısa kodları da rezerve kabul eder; 6060/6061 gibi çelişkili kodlar başka aileye dağıtılmaz.
- Mevcut kayıt özellikleri değişmeden kaydedilirse kaynak adları/kısa kodları yeniden türetilmez. Ar-Ge ölçü düzeltmesi ham kaynak kanıtını değiştirmez. Aynı ailedeki düzeltmelerde mevcut ürünün kısa kodu korunur.

## Doğrulamalar

- Derleme geçti; ayrı Test DB'deki 13 gerçek SQL kontrolü geçti.
- `verify-pdm.mjs`: 12.757 satırın her birinde üretim/article/kısa/sipariş/çap kodları, adlar, iş kimliği, teknik ölçüler ve 41 ham alan eşleşti; kaynak hash'i değişmedi.
- Canlı HTTP raporu: 2 ortak kod grubu/20 ürün, 10 aile/104 ürün, 124 ayrı kayıt doğrulandı.
- Yeni ürün önizlemesi aktarılan `180667021040012` kaydını buldu; yeni kayıt isteği 409 ile engellendi. Pilot DB'ye test ürünü eklenmedi.
- Canlı Excel yanıtı geri okunarak `0980` baştaki sıfırı, çap gösterimi ve kaynak Türkçe/İngilizce adları doğrulandı. Mevcut Excel dışa aktarma fixture testi de geçti.
- Aynı kaynakla ikinci aktarım denemesi, önceden tamamlandığını bularak veri değiştirmedi.
- Görsel tarayıcı etkileşim testi önceki izin/politika sınırlaması nedeniyle yapılmadı. API/Web çalışır durumda bırakıldı; yeni menü ve metadata için açık sayfa yenilenmelidir.

PDM silme aracı: `node scripts/delete-pdm-products.mjs` salt okunur önizleme, `--apply` açık silme parametresidir. Hedef yalnız workspace sahipliği doğrulanan MciProductPilot olur; kaynak işareti veya PDM_PRODUCT_IMPORTED geçmişi üzerinden seçilir. İşlem tek SQL transaction/kilit altında yürür; geri kalan verinin değişmediği doğrulanmadan commit yapılmaz. PDM kontrol raporu ürün kalmadığında geçmiş aktarımı güncel yükleme gibi göstermez.
