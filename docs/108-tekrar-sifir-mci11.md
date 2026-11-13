# Tekrar sayısı 0 ve MCI 11 doğrulaması

13.11.2026

`URt_OperasyonTekrarSayisi` 0 ve 1 desteklenir. Kaynak rota değeri değiştirilmez. Negatif, tanımsız veya 1'den büyük tekrar, sabit/parti süre ve dallanma kontrolleri korunur. Aynı ürünün güncel reçete ve süreleriyle tam eşleşen yerel Mikro iş emri örneği hâlâ zorunludur.

Grup tipli rota aşamalarında örnek iş emrindeki somut iş merkezi, mevcut `IS_MERKEZLERI.IsM_GrupKodu1..5` üyeliğiyle kontrol edilir. Farklı süre kullanan örnekler reddedilir. MCI 11 için eşleşen örnek `0000688 0003` oldu; en yeni örneğin FG süresi güncel rotayla farklı olduğu için seçilmedi.

MCI 11 önce gerçek SQL transaction içinde denendi ve geri alındı. Ardından kullanıcının talebi doğrultusunda mevcut MCI 11 fişi üzerinden birleşik akış tamamlandı:

- İş emri: `MCI0000011 0001`, Aktif, 100 adet `7670-22080004`.
- Tüketim: 100 adet `ST-BL-HSS-M04`.
- FG / TG / WS / Db / P: 17400 / 16200 / 6700 / 10800 / 9900 saniye.
- Kaynak reçete ve rota tüm alanlarıyla işlem öncesi/sonrası aynı. P tekrar sayısı 0 kaldı.
- MCI 11 fişi tek satır ve 100 adet planlandı; ikinci talep açılmadı.

Test: `test-request-route-support.mjs`, mevcut stok engeli, alternatif hammadde ve birleşik akış testleri geçti. İşleme ait doğrulama kayıtları `.local/mikro-sql/audit/mci11-repeat-zero-*` dosyalarında saklanır.
