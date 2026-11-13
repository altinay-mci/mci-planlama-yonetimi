# MF için çoklu hatve seçimi

8 Kasım 2026. Kullanıcı aynı çapta birden fazla MF hatvesi bulunduğunu belirtti. Çapa göre daraltma veya tüm tanımlı hatveleri gösterme seçeneklerinden **“Tüm hatveler + çoklu seçim”** seçildi.

- Hatve alanı, diğer çoklu alanlar gibi tekli/toplu anahtarından bağımsız çoklu seçilir. İkinci hatve ilkini kaldırmaz; tekrar tıklamak yalnız o hatveyi çıkarır.
- MF tanımına geçince otomatik hatve seçilmez. Kullanıcı en az bir hatveyi işaretler; boş hatvede önizleme düğmesi kapalıdır ve API de boş seçimi reddeder.
- Birden fazla hatve seçildiğinde toplu oluşturma açılır. Her seçili çap × her seçili hatve ayrı üründür. Tanımlı hatveler çapa göre filtrelenmez; PDM'de görülmeyen eşleşmeler gizlenmez.
- Standart M kuralı değişmedi: hatve kodu sabit 00. Yalnız MF seçenekli hatve alanında çoklu seçim açıldı.

M14 örneği:

| Seçilen hatve | Ürün ölçüsü/ad parçası | Üretim hatve kodu | Sipariş çap kodu |
| --- | --- | --- | --- |
| 1,00 mm | M14x1.00 | 03 | 14.005 |
| 1,25 mm | M14x1.25 | 04 | 14.006 |
| 1,50 mm | M14x1.50 | 05 | 14.007 |

Bu üç ürünün üretim kodları ve teknik kimlikleri farklıdır. Mevcut aile algoritması korunur: diğer aile özellikleri aynıysa article/aile kısa kodu ortaktır; çap-hatve gösterimi sipariş kodlarını ayırır. Yeni bir kod eşlemesi uydurulmadı; algoritmada tanımlı hatve ve sipariş eşlemeleri kullanılır. Mevcut ürünlerde toplu güncelleme yapılmadı.

Doğrulamalar:

- Core/API/web derlemesi geçti; son ön yüz düzenlemesi ayrıca derlendi.
- 16 çekirdek + 4 seçim mantığı testi, toplam 20 test geçti.
- Çekirdek testi: M14 × üç hatve = üç ayrı kod/ad/kimlik ve doğru sipariş çapları. İki çap × üç hatve = altı ürün.
- Canlı API önizlemesi M14 için aynı üç sonucu döndürdü; boş hatve 400 ile reddedildi. Kullanıcı veritabanına test ürünü eklenmedi.
- Görsel tarayıcı etkileşim testi önceki izin/politika kısıtı nedeniyle yapılmadı. Açık sayfa yenilenmelidir.
