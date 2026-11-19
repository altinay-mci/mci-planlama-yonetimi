# Ürün tanıtım kartlarında depo kuralı

Kullanıcı talebi: mamuller Mamul Depo'ya, Blank ve yarı mamuller Yarı Mamul Depo'ya bağlanır. Bağlı firma SBACNC_TEST'tir. Aktif depo listesinde Mamül Depo 6, Yarı Mamül Depo 5 olarak doğrulandı.

Kapsam, iptal edilmemiş STOKLAR ve URUNLER kayıtlarında stok cinsi 4 olan mamuller ile cinsi 3 olan Blank/yarı mamullerdir. Stok miktarları, reçeteler, rotalar, iş emirleri, hammadde ve sarf kartları bu işlem kapsamında değiştirilmez. Pasif fakat iptal edilmemiş üretim kartları da aynı depo kuralına tabidir.

Başlangıçta 12.811 mamul, 3.374 Blank/yarı mamul olmak üzere 16.185 tanıtım kartı bulundu. 22 kart zaten doğru depodaydı. 16.163 kartın öngörülen deposu değiştirilecek şekilde planlandı.

İşlem tamamlandı. Bağımsız son sorguda 12.811 mamulün tamamı depo 6, 3.374 Blank/yarı mamulün tamamı depo 5 olarak doğrulandı. Yanlış depoda kalan kart sayısı 0'dır. Birleştirilmiş sonuç `combined-result.json` dosyasına kaydedildi. İki aralıkta toplam 16.163 benzersiz kart güncellendi; mevcut taleplere veya iş emirlerine müdahale edilmedi.

`repair-product-depots.mjs` önce tam URUNLER satırlarının yedeğini ve SHA256 özetli planını oluşturur. İlk kayıt tek başına, devamı en fazla 100 kayıtlık gruplarla resmi KayitKaydetV2 API'sinde tablo 63 güncellemesi olarak gönderilir. Yalnız GUID, stok kodu ve uru_ongorulendepo gönderilir. Her grup geri okunur; depo alanı ve olağan denetim alanları dışında değişiklik olmadığı kontrol edilir. Daha önce hedef değere ulaşmış kayıtlar tekrar yazılmaz. Son kontrolde kapsamdaki tüm kartların hedef depoları denetlenir.

Bu çalışma için yedek ve işlem kayıtları `.local/mikro-api/depot-repair/2026-11-18T10-39-03-444Z` altındadır. `before.json` önceki tam satırları, `plan.json` değişiklikleri, ilerleme dosyaları doğrulanan kayıtları içerir. Nihai sonuç, tüm kayıtların kontrolü tamamlandığında `result.json` ve `after.json` üzerinden doğrulanır. Birden fazla aralık işlenirse toplam değişiklik sayısı benzersiz plan satırları üzerinden hesaplanır.

Yeni ürün tanıtım kartlarının aktarımında da mamul için 6, Blank/yarı mamul için 5 gönderilir. Ürün tanıtım kartı ekranında aktarımda kullanılacak öngörülen depo salt okunur gösterilir. Önceden oluşmuş üretim taleplerinin ve iş emirlerinin depo alanları geriye dönük değiştirilmez.

Kontroller: API ve web derlemeleri, otomatik depo testi, Mikro aktarım regresyon testi, her gerçek güncelleme grubunun tam alan geri okuması. Bu değişiklik GitHub'a gönderilmez.
