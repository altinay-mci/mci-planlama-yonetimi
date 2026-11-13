# Fason sevk tarihi ve geçen gün takibi

12 Kasım 2026

İş emrinin fason olarak sınıflandırılması önceki kullanıcı kararıyla aynı iş emrinde yarı mamul tüketimi ve mamul çıktısından yapılır. Başlık fason bayrağı kullanılmaz.

## Gerçek sevk kaynağı

Mikro test kopyasında iş emri bağlantılı STOK_HAREKETLERI kayıtları incelendi. Fiziksel sevk için sth_iptal=0, sth_cins=8, sth_tip=1, sth_normal_iade=0, pozitif miktar, bugün veya öncesi hareket tarihi kullanılır. İş emri sth_isemri_gider_kodu alanından eşleştirilir. Sevk edilen stok aynı iş emrinin yarı mamul tüketim satırında bulunmalıdır. Ürün kodu benzerliğinden eşleşme üretilmez.

Kaynak tarih sth_tarih; evrak oluşturma veya iş emri açılış tarihi değildir. Kaynak miktarı sth_miktar. İlk birimi doğrulanamayan hareketler miktar tahmini yapılmadan dışarıda bırakılır. Normal girişler, iadeler, üretim tüketimi, mükerrer GUID ve başka iş emri kayıtları dışarıda bırakılır. Her parçalı sevk kendi tarihiyle ayrı satırdır. Gün hesabı SQL sunucusunun bugünün tarihine göre takvim günüdür.

Resmi alan belgesi: https://apidocs.mikro.com.tr/tablo-alan-adlari/stok_hareketleri

## Arayüz

Siparişten üretim planlama ekranında fason beklenen girişin iş emri düğmesinden açılan pencerede Fasona çıkış kayıtları tablosu bulunur: İş emri, Sevk tarihi, Sevk edilen ürün/adı, Sevk miktarı/birim, Kaç gün oldu, Fiş/satır. Aynı bilgi normal iş emri ilerleme penceresinde de kayıt bulunursa gösterilir. Pencere açılırken güncel Mikro verisi okunur. Sevk bulunmaması beklenen iş emrinin olmadığı anlamına gelmez.

Bu aşama gerçek sevki ve sevk tarihini gösterir. İade/dönüşün her sevke dağıtılması, dışarıda kalan miktar ve kapanmış iş emirlerinin tarihçesi tamamlanmış değildir. Sevk miktarı Toplam beklenen diye etiketlenmez.

## Doğrulama

Test kopyasındaki 000043 002 iş emri, 7670-22180008-HC yarı mamulü, 10 ADET, 29.10.2026 sevk tarihi ve 12.11.2026 için 14 gün API geri okumasıyla doğrulandı. Kullanıcının ekran görüntüsünde aynı iş emri için 11.11.2026 yer aldığı halde test kopyası 29.10.2026 içeriyor; tarih değiştirilmedi.

pnpm build, test-planning-departures.mjs, test-planning-outsourcing.mjs, test-planning-quantities.mjs geçti. Parçalı sevk, gün hesabı, mükerrer hareket, ileri tarih, iade, farklı iş emri ve farklı birim kontrolleri var. Gerçek kayıtlara yazma yapılmadı. Tarayıcı görsel kontrolü yapılmadı.
