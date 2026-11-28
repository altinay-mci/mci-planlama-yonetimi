# Yönetim mamul satış analizi

Sol menüde **Satış & Sipariş Analizi** ekranı yalnız Yönetim departmanına açıktır. Menü gizlemesine ek olarak sunucu yetki kontrolü uygulanır; istemcinin gönderdiği departman başlığı oturumdaki departmanla değiştirilir.

## Rapor kapsamı

Mikro STOK_HAREKETLERI tablosundan, STOKLAR üzerinde mamul (sto_cins=4) olan, faturaya bağlanmış satış ve müşteri iade hareketleri okunur. Fatura tarihi CARI_HESAP_HAREKETLERI kaydından alınır. Tutar, hareket mal bedelinden altı iskonto alanı düşülerek hesaplanır; KDV ve masraflar dahil değildir. İadeler ayrı gösterilir ve net satıştan düşülür. Dövizler çevrilmez veya birbiriyle toplanmaz. Birim işaretçisi 1 dışında olan kayıtta doğrulanmamış dönüşüm yapmak yerine okuma durdurulur ve önceki kopya korunur.

Müşteri CARI_HESAPLAR, şehir ve ülke ise hareketin cari kodu ve adres numarasına bağlı CARI_HESAP_ADRESLERI kaydından gelir. Ana ve alt gruplar STOK_ANA_GRUPLARI / STOK_ALT_GRUPLARI tablolarından alınır; alt grup ana grup koduyla birlikte eşleştirilir. Katalog serisi varsa STOKLAR_USER.Katalog_serisi, aksi halde yerel ürünün kayıtlı algoritma sürümü üzerinden çözülür. Özel ürünlerin katalog serisi boş kabul edilir. Standart/özel ve kendi üretimimiz/hazır alınan ayrımı yerel ürün kaydından gelir. Bilinmeyen sınıflar veya adresler tahmin edilmez, Belirtilmemiş olarak görünür.

Tarih, ülke, şehir, seri, ürün türü, tedarik şekli, ana/alt grup, para birimi ve miktar birimi filtreleri bulunur. Satış listesi müşteri adı, mamul adı, üretim kodu ve kısa kodu içerir. Arama ve özet görünümler filtre kapsamının tamamında hesaplanır; detay sayfalaması toplamları değiştirmez. Farklı birimlerde miktarlar toplanmaz.

## Yenileme ve bağlantı kesintisi

API çalıştığı sürece 15 dakikalık süreyi sunucu takip eder. Kontrol döngüsü 60 saniyedir; kullanıcı ekranı kapatsa da çalışır. Sunucu kapalıyken görev çalışmaz; açılışta süre dolmuşsa yeniden denenir. Aynı anda gelen yenilemeler tek okumayı paylaşır. Ekranın dakikalık sorgusu yalnız yerel raporu okur. Mikro’dan yenile düğmesi ayrıca veri toplama başlatır.

Başarılı sonuç `.local/management-sales/snapshot.json` dosyasına atomik olarak kaydedilir. Şema, satır sayısı, satır benzersizliği ve okuma öncesi/sonrası kaynak kontrolü doğrulanmadan yeni kopya kullanılmaz. Bağlantı, doğrulama veya dosya yazma hatası eski başarılı kopyayı silmez. Kopya Mikro hedef ayarlarına bağlanır; farklı firma/sunucuya ait kopya gösterilmez. Bu dosya mali veri içerir ve diğer `.local` verileri gibi yalnız sunucuda saklanmalıdır.

Çevrimdışı mod Mikro çağrılarını durdurur. İlk başarılı satış okuması henüz yoksa açık bir boş durum gösterilir. Planlama kopyasında bulunmayan tutarlar veya adresler üretilmez, taslaktaki örnek veriler kullanılmaz. Kaynak entegrasyonunun gerçek Mikro ortamındaki mali mutabakatı bağlantı açıldıktan sonra örnek faturalar ve iadelerle yapılmalıdır.

## Doğrulama

### İlk ayrıntılı okuma öncesi geçmiş miktarlar

Başarılı ayrıntılı satış kopyası henüz yoksa, mevcut Mikro ayar revizyonuyla eşleşen `.local/planning/snapshot.json` içindeki `netSales` özeti okunur. Yalnız aynı kopyanın mamul olarak işaretlediği kartlar gösterilir. Kartı bulunamayanlar, yarı mamul, blank ve hammaddeler dahil edilmez. Ürün kodu, adı, kısa kodu, net satış miktarı ve kart birimi; varsa yerel seri/tür/tedarik sınıflarıyla listelenir. Arama, sınıf filtreleri ve sıralama bu miktar görünümünde ayrıca uygulanır.

Bu veri eski sorgunun kayıt başlangıcından okuma tarihine kadar biriken satış eksi iade hareket miktarıdır. Başlangıç tarihi, işlem tarihleri, ayrı satış/iade miktarları, fatura bağlantısı ve birim dönüşüm ayrıntıları saklanmamıştır. Tarih aralığı seçimi veya sahte zaman grafiği gösterilmez; miktarlar ürünler arasında toplanmaz. Tutar, şehir, ülke ve müşteri bilgileri üretilmez. Yeni raporun başarılı ilk ayrıntılı Mikro okuması bu geçici görünümün yerini otomatik alır. Eski planlama dosyası değiştirilmez.

`node scripts/test-management-sales.mjs`, `node scripts/test-management-sales-ui.mjs` ve `node scripts/test-auth.mjs`. Testler gerçek Mikro’ya yazmaz, ayrı geçici dosyalarda çalışır.
