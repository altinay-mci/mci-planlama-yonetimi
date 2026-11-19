# Operasyon süreleri ve üretim yeri

İş emri oluştururken iki ayrı kaynak kullanılır:

- Hazırlık ve birim işlem süreleri ürünün kaydedilmiş reçete/görsel rotasından gelir. Toplam süre = hazırlık + adet × birim işlem süresi. Operasyon detayındaki genel süreler ürüne kopyalanmaz.
- İş merkezi veya iş merkezi grubu güncel Mikro operasyon detayından gelir. Reçetede önceden saklanmış merkez yeni iş emrinde kaynak kabul edilmez.

Ürün rotası ekranında üretim yeri kaynağı ve çözülmüş merkez/grup gösterilir. Birden çok detay varsa miktar aralığı ve düşük öncelik numarası değerlendirilir. Aynı öncelikte farklı yerler bulunduğunda kullanıcı uygun detayı seçer. Açıkça seçilen detayın miktar aralığı iş emri adedinde yeniden kontrol edilir.

Grup seçilmişse grup kartı ve aktif üyeleri doğrulanır; makine rastgele atanmaz. Native rota planında operasyon kodu ve operasyon detay satırı bağlantısı korunur, gerçek iş merkezi planlama atamasını bekler. İzleme ekranı grup bilgisini ayrıca gösterir. Ürün süreleri native rota planına açık süre olarak aktarılır; Mikro detay sürelerine geçilmez.

Eksik operasyon detayı veya aktif üyesi olmayan grup açık hata verir. Yeni operasyon/grup eşleşmeleri tahmin edilerek oluşturulmaz. Mevcut iş emirleri ve işlenmiş üretim kayıtları topluca değiştirilmez.

## Kontrol

- `node --test apps/web/test/route-selection.test.mjs apps/web/test/route-timing.test.mjs`
- `node scripts/test-visual-route-timing.mjs`
- `node scripts/test-operation-location-policy.mjs --live`

Son test iki farklı ürün süresiyle canlı test firmasındaki TG/T grubu üzerinden gerçek SQL iş emri eklemelerini sınar. Tüm test eklemeleri transaction rollback ile geri alınır. MCI 19 kaydı değiştirilmez. Süreler, miktar/öncelik seçimi, eksik tanımlar ve rastgele makine atanmaması kontrol edilir.

GitHub'a gönderim yapılmaz.
