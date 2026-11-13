# Sipariş kutularından iş emri ve mevcut iş emri malzeme ihtiyaçları

- Mamul, yarı mamul ve Blank kutuları pozitif tam sayı girildiğinde iş emri oluşturma akışını açar. Girilen miktar talep formuna taşınır. Talep, planlama ve aktifleştirme onayları korunur.
- Açık iş emrinin kalan çıktı miktarı beklenen giriştir; tüketilmemiş malzeme planı ayrıca alt ihtiyaçtır. Malzeme miktarı stok hareketlerindeki gerçekleşmiş tüketim düşülerek alınır. Stok ikinci defa rezervasyon olarak düşülmez.
- Siparişe ayrılan iş emri çıktısının oranında kalan tüketim siparişe bağlanır; kalan kısım iş emrinin bağımsız ihtiyacıdır. Yeni üretim önerisiyle aynı tüketim iki kez oluşturulmaz.
- Döngü oluşturan iş emri malzeme bağlantıları beklenen girişe dahil edilmez ve ilgili ürün kontrol gerekli olarak işaretlenir. Çok çıktılı iş emirlerinde malzeme paylaşımı doğrulanmadan yenileme reddedilir.
- Doğrulama: core testleri, test-planning-existing-materials.mjs, test-planning-quantities.mjs, test-order-plan-scope.mjs ve tam derleme.
