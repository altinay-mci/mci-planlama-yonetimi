# Otomatik müşteri ve ana grup kodları

10 Kasım 2026

- Müşteri grup kodu standart üründe ailenin mevcut kısa kodudur. Ayrı bir kullanıcı girişi değildir. Eski sıfırla başlayan kısa kodlar aynen korunur. Özel üründe kısa kod türetilmediğinden müşteri grup kodu boştur.
- MikroDesktop_SBACNC üzerinde SELECT ile ürün kodu öneki / ana grup dağılımı incelendi: 1806 ve 1816 HC kayıtlarında 01.01, 1807 ve 1817 SP kayıtlarında 01.02 eşleşmesi bulundu. Boş ve 11.01 istisnaları bulunduğundan bunlar yeni ürünler için genel kurala dönüştürülmedi.
- Ana grup eşlemesi kodlama algoritmasındaki katalog serisinin koduyla yapılır: 6 → 01.01 HC Serisi, 7 → 01.02 SP Serisi. Böylece özel ürünün rastgele üretim kodunda da doğru katalog serisi esas alınır.
- TI-HSS-E (4) ve TI-HSS-E-PM (5) için kaynaktaki ana grup alanları boştu; kullanıcıdan eşleme soruldu. Yanıt gelene kadar bu serilere ana grup atanmaz. Ekranda eşleme beklendiği belirtilir.
- Ürün ayrıntısında müşteri grup kodu ile ana grup kodu/adı salt okunurdur. Birim ve web bayrağı Planlama tarafından düzenlenebilir.
- Otomatik alanlar yeni kayıt, özellik güncellemesi, ürün listesi/ayrıntısı, Excel dışa aktarımı ve yerel Mikro aktarım taslağında uygulanır. Eski elle girilmiş değerler gösterim/taslakta otomatik kuralı geçersiz kılamaz. Mikro veritabanına yazılmadı; mevcut Pilot kayıtlarına toplu veri düzeltmesi yapılmadı.

## Doğrulama

Derleme, 23 core testi, 39 frontend/model testi ve izole SQL Server testleri geçti. API yeniden başlatıldı; mevcut standart ürünlerde müşteri grup kodunun kısa kodla aynı, ana grubun HC/SP serisine uygun geldiği doğrulandı.
