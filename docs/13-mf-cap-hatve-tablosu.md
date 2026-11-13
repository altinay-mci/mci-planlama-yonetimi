# MF çap–hatve eşleşme tablosu

8 Kasım 2026. Kullanıcı ürün listesini yalnız örnek olarak verdiğini belirtti; sabit 33 ürün şablonu istenmedi. İhtiyaç, bir işlemde birden fazla çap için farklı hatveleri seçebilmektir.

MF'de iki seçim yöntemi vardır:

- **Çap–hatve tablosu (varsayılan):** Satırlar çap, sütunlar algoritmada tanımlı tüm hatvelerdir. Her işaretli kutu tek çifttir. M06 için 0,50/0,75 ve M14 için 1,00/1,50 seçimi yalnız dört çift oluşturur; fazladan çapraz kombinasyon üretilmez.
- **Tüm kombinasyonlar:** Önceki bağımsız çap ve çoklu hatve seçimi korunur. Her çap × her hatve üretilir. Bütün çaplara aynı hatveleri uygulamak için kullanılabilir.

Tabloda tek kutu, satır, sütun ve görünen bütün çiftler seçilebilir. Çap arama, yalnız seçili çapları gösterme ve seçimleri temizleme vardır. Algoritmadaki hatveler çapa göre gizlenmez; örnek/PDM listesi sabit izin listesi değildir.

Kaplama, kanal, form ve tolerans seçimleri işaretlenen çiftlere uygulanır. Bir toleransta başka, diğer toleransta farklı çiftler gerekiyorsa bağımsız aile grupları kullanılabilir. Aynı ürün gruplar arasında tekrar seçilirse mevcut mükerrerlik kontrolü işlemi durdurur.

API'de isteğe bağlı `diameterPitches: [{diameter,pitch}]` alanı eklendi. Çekirdek bu alan varsa çap ve hatveyi ayrı çarpmaz, verilen çiftleri kullanır. Alan yalnız MF'de kabul edilir; boş/tekrarlı/geçersiz çiftler reddedilir. Alan yoksa önceki çap × hatve davranışı korunur. Şema migration'ı gerekmez; kayıtlar tek tek normal ürün olarak saklanır.

MF'den standart M'ye geçişte eşleşme durumu temizlenir. Mevcut ürünlerde toplu değişiklik yapılmadı; örnekler kullanıcı veritabanına eklenmedi.

Doğrulama: üretim derlemesi başarılı; 17 çekirdek + 5 seçim mantığı testi (22 toplam) geçti. Canlı HTTP ve ayrı test DB'de M06×0,50/0,75 + M14×1,00/1,50 yalnız dört ürün verdi; aynı çiftlerde iki tolerans sekiz ürün verdi. Tekrar kayıt 409 ile engellendi. Gerçek SQL kontrol grubu sayısı 16. Görsel tarayıcı etkileşim testi önceki izin/politika kısıtı nedeniyle yapılmadı.

12 numaralı belgedeki bağımsız çap × hatve seçimi kaldırılmadı; artık “Tüm kombinasyonlar” seçeneğidir. Yeni tablo kullanıcının sonraki açıklamasını karşılar. Açık sayfa yenilenmelidir.
