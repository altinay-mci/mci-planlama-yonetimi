# Özel ürün müşterisi ve sol diş son eki

8 Kasım 2026. Kullanıcının ek istekleri uygulandı.

## Özel ürün müşteri adı

- Özel ürün türü seçilince **Müşteri adı** zorunlu alanı görünür. Baş/son boşluklar kırpılır; 1–200 karakter kabul edilir. Boş veya yalnız boşluk içeren adla önizleme/kayıt hem API hem kodlama çekirdeğinde reddedilir.
- Toplu oluşturma grubundaki müşteri adı o gruptaki bütün özel ürünlere kaydedilir. Diş algoritmasını değiştirirken müşteri adı korunur.
- Önizleme, ürün listesi, ürün ayrıntısı ve Excel çıktısı müşteri adını gösterir. Liste araması müşteri adını da kapsar. Planlama sonradan düzenleyebilir; Ar-Ge değiştiremez.
- customerName JSON ürün verisine eklenir; şema migration'ı gerektirmez. Önceden oluşturulmuş müşterisiz özel kayıtlar topluca değiştirilmedi; müşteri bilgisi tahmin edilmedi. Planlama bu kayıtları ayrıntı ekranında tamamlayabilir.
- Müşteri adı teknik ürün kimliğine dahil edilmez. Önceden kabul edilen “aynı teknik özelliklerle ikinci ürün açılmaz” kuralı geçerlidir; yalnız müşteri adını değiştirerek mükerrerlik kontrolü aşılmaz.
- Rastgele ana kod hâlâ sıfırla başlamayan 10 rakamdır. Article/aile kısa kodu üretilmez.

## Sol diş

Kullanıcı sol yön için kod gövdesinde yeni hane yerine son ek istedi. Önceden kaynak eşlemesi bulunmadığından sol yönü reddeden kontrol kaldırıldı. Hem standart hem özel üründe son ek sırası:

| Soğutma / yön | Üretim kodu biçimi |
| --- | --- |
| Dıştan / Sağ | ANA_KOD |
| Dıştan / Sol | ANA_KOD-L |
| ICAR / Sağ | ANA_KOD-ICAR |
| ICAR / Sol | ANA_KOD-ICAR-L |
| ICA / Sol | ANA_KOD-ICA-L |
| ICR / Sol | ANA_KOD-ICR-L |

Mevcut son ek yazımına uygun olarak tire çevresinde boşluk kullanılmaz. Türkçe/İngilizce adlarda Sol Diş/Left-Hand yer alır. Sağ/sol ürünlerin teknik kimliği ayrıdır. Önizleme, oluşturma ve mevcut ürünün yönünü değiştirme aynı suffix işlevini kullanır; sola geçerken L eklenir, sağa dönerken kaldırılır. Eski ürünler kendiliğinden yeniden kodlanmadı.

## Doğrulama

- Üretim derlemesi geçti.
- 15 çekirdek testi: ek sırası, üç soğutmayla sol yön, yönün ad/kimlik etkisi, müşteri zorunluluğu ve kırpılması dahil.
- 15 gerçek SQL kontrol grubu: müşterisiz özel kaydın reddi, müşteri adının kalıcı olması/düzeltilmesi/aranması, Ar-Ge reddi, özel 10-rakam-ICAR-L, standart ICAR-L ve sağa dönüş dahil. Yalnız ayrı test DB'de çalıştı; kullanıcı ürünlerine test kaydı yazılmadı.
- Excel dışa aktarma fixture'ı başarılı: 61 sütun, müşteri adı ve mevcut kaynak alanları korundu.
- Canlı HTTP önizlemeleri: eksik/boş müşteri 400, dolu müşteri kırpılarak döndü; standart -L/-ICAR-L ve özel -ICAR-L doğrulandı. Pilot ürünü oluşturulmadı.
- Tarayıcı görsel testi önceki izin/politika sınırı nedeniyle yapılmadı. Açık sayfa güncel alanlar için yenilenmelidir.
