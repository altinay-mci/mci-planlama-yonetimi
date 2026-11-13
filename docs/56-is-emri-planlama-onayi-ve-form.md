# İş emri onayı, üretim bildirimi ve form

11 Kasım 2026

## Akış

1. Sipariş / İş emri → İş emri önerileri: Planlama miktarını değiştirin, alt ihtiyaçları yeniden hesaplayın.
2. İş emri aç: kaynak ihtiyaçlar Mikro’dan tekrar okunur. Ürün tanıtım kartı, asıl reçete ve rota bulunmalıdır. Önerilen, net ihtiyaç, minimum ve onay miktarı karşılaştırılır.
3. Planlama onayından sonra UretimIsEmriOlusturV2 çağrılır. Yeni iş emri ve üretim miktarı okunarak doğrulanır. Aynı onay ikinci kez kayıt oluşturmaz. Sonuç belirsizse otomatik tekrar denenmez.
4. Mikro iş emirleri: Gerçekleşen toplam adet alanı mevcut üretim dahil toplamdır. Örneğin mevcut 40, girilen 55 ise yalnız 15 yeni bildirilir.
5. Üretimi bildir / Kapat: Planlama onayından sonra stok girişi oluşturan son operasyon için OperasyonTamamlamaFisKaydetV2 çağrılır. Fiş ve stok girişi doğrulanınca iş emri durumu KayitKaydetV2 ile kapatılır. Sıfır farkta yeni üretim fişi oluşturulmaz.
6. İş emri formu: gerçek Mikro iş emri kodu, ürünler, miktarlar, üretim/tüketim satırları ve operasyon sırası okunur. Önizlemeden yazdırılır. Öneri formu ayrı bir taslaktır.

## Kontroller

- Planlama rolü ve SBACNC_TEST veritabanı doğrulaması zorunludur.
- Onay 10 dakika geçerlidir; kaynak değişirse yeniden önizleme gerekir.
- Aktarım başlamadan önce yerel onay günlüğüne durum yazılır. Zaman aşımı/belirsiz sonuçta tekrar gönderim engellenir.
- Gerçekleşen toplam mevcut stok girişinden düşük olamaz. Düşürme işlemi düzeltme fişi gerektirir.
- İlk sürümde kapatma tek çıktılı ve adet birimli iş emirleriyle sınırlıdır.
- Yeni üretim bildirimi için stok girişi oluşturan son operasyon tekil, iş merkezi tanımlı olmalıdır. Önceki operasyonların miktarları hedefi karşılamalıdır. Eksikler varsayılarak tamamlanmaz.
- Son operasyon toplamı ile mevcut stok girişi uyuşmuyorsa işlem durur.
- Üretim fişi veya stok girişi doğrulanamazsa iş emri kapatılmaz. Kısmi işlem oluşmuş olabilir; Mikro kayıtları incelenmelidir.

## Ürün kapsamı

Üretilecek ürünler yalnız Mikro sto_cins 3 (yarı mamul, Blank dahil) ve 4 (mamul) kartlarıdır. Ticari mal siparişleri üretim önerisine alınmaz. Reçetede kullanılan diğer stok cinsleri yalnız bileşen olarak gösterilir.

## Doğrulama ve sınırlar

- Derleme başarılı.
- scripts/test-planning-jobs.mjs: sahte API ile onaysız yazma yapılmaması, çift onay, kaynak değişikliği, yalnız miktar farkının bildirilmesi, başarısız stok doğrulamasında kapatmama ve rol kontrolü geçti.
- scripts/test-planning-quantities.mjs: minimum miktarlar, alt ihtiyaçların yeniden hesaplanması, ortak ihtiyacın tek hesaplanması ve eksik üretim uyarısı geçti.
- Gerçek test veritabanından 2.962 iş emri/ürün satırı okundu. 0000836 0002 formunda 2 malzeme ve 6 operasyon doğrulandı.
- SBA-M-0022 ticari malı ürün/sipariş/öneri listelerinden çıkarıldı; filtre sonrası 186 satış siparişi satırı okundu.
- Gerçek Mikro yazma çağrıları bu geliştirme sırasında çalıştırılmadı. Oluşturma ve üretim bildirimi/kapatma ilk Planlama onayında test firmasında uçtan uca doğrulanacaktır.
- Tarayıcı yerel adres izni engellendiğinden ekran ve basılı sayfa görsel doğrulaması tamamlanmadı.

## Kaynaklar

- [Üretim iş emri oluşturma](https://apidocs.mikro.com.tr/apis/uretim/paths/~1api~1apimethods~1uretimisemriolusturv2/post)
- [Operasyon tamamlama](https://apidocs.mikro.com.tr/apis/operasyon-tamamlama)

## Yerel sürümün görünmemesi

5173 üzerindeki Vite süreci eski dönüştürülmüş App.tsx içeriğini sunuyordu. Yeniden başlatıldı; Windows için dosya izleme polling etkinleştirildi. HTTP üzerinden güncel OrderPlanning modülü ve menü doğrulandı.
