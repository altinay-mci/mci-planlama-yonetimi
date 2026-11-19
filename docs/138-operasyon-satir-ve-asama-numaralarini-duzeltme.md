# Operasyon kaldırma/ekleme sonrasında sıralama

MCI0000020 0001 üzerinde iki operasyon Mikro tablosunda mevcut olduğu halde satır numaraları 2/3, aşamalar 3/4 idi. İlk satırları silip yeni satırları son sıra numarasından eklemek native Mikro görüntüsüyle uyumsuz kalıyordu.

Plan kaydı artık satırları 0’dan başlayan kesintisiz sıraya getirir. Üretim/stok geçmişi veya işlem görmüş operasyon bulunmuyorsa aşamalar da 1’den başlatılır; sonraki aşama bağlantıları ve malzeme planının tüketim/üretim aşamaları aynı işlemde eşleştirilir. Geçmiş bulunan işlerde operasyon GUID’leri ve aşama kimlikleri korunur; yalnız görüntü satırları sıralanır. Smallint aşama sınırı kontrol edilir.

İş emri/satır benzersiz indeksi nedeniyle önce geçici satır numaraları kullanılır. Son yazım, değerleri orijinal kayıtla aynı olsa bile zorunlu uygulanarak hiçbir satırın geçici numarada kalmaması sağlanır. İşlem sonunda sıra, zincir, operasyon sayısı ve malzeme aşamaları tekrar doğrulanır.

MCI0000020 0001: **01 → P**, 70 adet, satırlar **0/1**, aşamalar **1/2**. Merkezler 16.11 ve FL-03 olarak korundu. Yedek: `.local/mikro-sql/audit/cae458d0-2b08-46b7-b5e8-e2be444e287e-operation-numbering-before.json`.

Önceki düzeltme kapsamında MCI0000021 0001 üzerinde de aynı boşluk giderildi: **HT → P**, 18 adet, satırlar **0/1**, aşamalar **1/2**. Merkezler FG-03 ve FL-01 olarak korundu. Yedek: `.local/mikro-sql/audit/a630c99f-8013-48f1-8ea8-552500510ce9-operation-numbering-before.json`.

Kontroller: `test-operation-numbering.mjs --live` tüm eski operasyonların kaldırılıp iki yeni operasyonun eklenmesini ve değiştirilmeden kalan satırların geçici numaralardan geri getirilmesini gerçek SQL işlemi içinde doğrular, sonra geri alır. Genel plan ve geçmişli iş emri regresyonları da geçer. GitHub’a gönderim yapılmaz. Mikro uygulamasının görsel sonucu kullanıcı ekranından tekrar kontrol edilmelidir; yapılan bağımsız doğrulama tablo kayıtları ve uygulama API’si üzerindedir.
