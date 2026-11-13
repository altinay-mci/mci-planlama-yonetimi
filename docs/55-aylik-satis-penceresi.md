# Aylık satış penceresi

11 Kasım 2026

Ürün şemasındaki mamul satırlarında net satış miktarı ve **Aylık detay** düğmesi gösterilir. Düğme ayrı bir pencere açar. Yıl filtresi, aylık satış, iade, net satış ve dönem toplamı bulunur. Hareket olmayan aylar sıfır gösterilir; gelecekteki aylar gösterilmez. Veriler seçili SBACNC_TEST veritabanının geçmişiyle sınırlıdır.

Mikro API üzerinden STOK_HAREKETLERI okunur. İptal edilmiş veya gelecekte tarihli hareketler hariçtir. Müşteri hareketlerinde toptan, perakende, dış ticaret ve ithalat-ihracat cinsleri (0, 1, 2, 12) kullanılır. Normal çıkış satış, iade giriş satış iadesi kabul edilir. Net = satış − iade; negatif net miktar korunur. Miktarlar stok kartının birinci biriminde gösterilir. Stok açılışı, sayım, transfer, üretim, fason ve satın alma bu toplama dahil edilmez.

Şema satırlarının tamamı toplanarak genel satış toplamı oluşturulmaz: aynı mamul birden fazla dalda yer alabilir. Aylık pencere yalnız seçilen stok kodunun hareketlerini sorgular. Şemanın net satış değeri son genel yenileme anını, aylık pencere açılışındaki sorgu ise güncel okuma anını esas alır.

Kaynak: [Mikro stok hareketleri alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/stok_hareketleri).

## Kontrol

- 180747132080006 için 20 hareketli ay ve 2.183 adet net satış okundu.
- Her ay için satış − iade = net eşitliği doğrulandı.
- Şema toplamıyla aylık toplam eşitliği doğrulandı.
- 18.811 stok kartı ve 210 açık satış siparişi ile genel okuma tamamlandı.
- Tarayıcının yerel adres erişimi önceki kontrolde kullanıcı izin politikasıyla engellenmişti; bu geliştirmede görsel kontrol yapılmış sayılmaz.
