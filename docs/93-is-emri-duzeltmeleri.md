# İş emri bazında fiş ve hammadde düzenleme

Tarih: 12.11.2026

## Ekranlar

- İş Emri İzleme > Operasyonlar / Fişler > tamamlama fişi satırları: **Adetleri düzelt**.
- İş Emri İzleme > Malzeme planı > tüketilen hammadde: **Hammaddeyi düzenle**.
- Eski/yeni değerler, zorunlu düzeltme nedeni ve ikinci Planlama onayı vardır.
- Kapalı iş emirleri ve kilitli kayıtlar düzenlenemez. Ar-Ge erişemez.
- Onaydan önce Mikro kaydı yeniden okunur; sürüm veya kaynak değişmişse istek durur. Tam zaman hassasiyeti için lastup tarihi ISO metin olarak ayrıca okunur.
- Onaylar ve sonuçlar `.local/planning/work-order-edits.json` içinde tutulur. Tamamlanan onay ikinci kez yazmaz. Belirsiz sonuçta otomatik tekrar yapılmaz.

## Hammadde planı

Yalnız iş emrinin tüketim satırındaki `upl_kodu`, toplam `upl_miktar` ve eşit toplam `upl_sarfmiktari` değerleri güncellenir. Güncelleme GUID üzerinden tablo 59'a gönderilir; ana reçete değiştirilmez. Hammadde listesi Mikro stok cinsi 11'den okunur. Yeni malzemenin stok birimi eskisiyle aynı olmalıdır. Miktar ekranda belirtilen birimdedir; gram/kg gizli dönüşümü yoktur.

Kullanıcı kararı: tüketim başlamışsa değişiklik Mikro üzerinden yapılır. İş emrine bağlı iptal edilmemiş çıkış hareketi veya üretim/fire bildirimli tamamlama fişi varsa burada engellenir. Böylece henüz stok çıkışı oluşmasa da üretime başlanmış iş emrinin hammadde planı değiştirilmez. Teslim edilmiş rezervasyonlar, rezervasyonun altında miktar, farklı sarf katsayısı ve aynı hammaddenin ikinci satırda bulunması da engellenir.

Gerçek test: SBACNC_TEST iş emri 0000026 0002 tüketim satırında B-S705-Ø18,5 → B-S705-Ø14,7 ve 54,192738 → 54,202738 değişimi API ile doğrulandı; ardından aynı yöntemle ilk değerler geri getirildi. Değişen alanlar yalnız kod, miktar, sarf miktarı ve Mikro güncelleme kullanıcı/tarihi oldu.

## Tamamlama fişi — devam eden dış sistem engeli

Resmî `OperasyonTamamlamaFisDuzeltV2` çağrısı bağlandı. GUID ile mevcut satırın tamamlanan/fire miktarları gönderilir. Çok birimli dönüşüm belirsizse Mikro'ya yönlendirilir. Başarı ancak fiş tekrar okunduğunda iki miktar doğrulanırsa gösterilir; fişin diğer satırlarının korunması da kontrol edilir. Yeni tamamlama fişi oluşturulmaz, doğrudan SQL ile hareket değiştirilmez.

**Gerçek Mikro entegrasyon testi başarılı değil.** Test kopyasındaki fiş 8840 / iş emri 0000822 0003 için API “Operasyon tamamlama evrağı kaydedilemedi!” hatası verdi. Belgelenen GUID+miktar biçimi ve mevcut iş alanlarıyla gönderim de reddedildi. Her deneme sonrası kaynak miktarlar kontrol edildi: tamamlanan 1, fire 0 olarak korundu. Bu nedenle stok hareketlerine bağlı düzeltme davranışı henüz doğrulanamadı. Ekran/API bağlantısı hazır olsa da bu özelliğin uçtan uca çalıştığı iddia edilemez; Mikro API tarafındaki kayıt reddi çözülmelidir.

Referanslar:
- [Operasyon tamamlama fişi düzeltme](https://apidocs.mikro.com.tr/apis/operasyon-tamamlama/paths/~1api~1apimethods~1operasyontamamlamafisduzelt/post)
- [Üretim malzeme planlama — tablo 59](https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_malzeme_planlama)

## Kontroller

- Tam proje derlemesi başarılı.
- `scripts/test-work-order-edits.mjs`: yetki, yazmasız önizleme, onay, tekil gönderim, kaynak değişimi, reddedilen/belirsiz sonuç, geri okuma ve tüketim engeli geçti.
- `scripts/test-work-order-monitor.mjs`: mevcut liste/detay/filtre kontrolleri geçti (salt okunur).
- Çalışan API üzerinde hammadde listesi ve malzeme satırı kimliği doğrulandı. 0000809 0010 için üretim/tüketim engeli 400; Ar-Ge erişimi 403; geçersiz miktar/kimlik 400 döndü.
- API yeniden başlatıldı; sağlık kontrolü başarılı. Yerel ve LAN web derlemesi güncel. Tarayıcıda görsel doğrulama yapılmadı.
