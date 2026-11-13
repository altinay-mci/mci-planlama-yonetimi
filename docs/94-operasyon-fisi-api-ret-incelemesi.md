# 230061 — operasyon tamamlama düzeltmesi, ret incelemesi

12.11.2026

## Kesin kapsam

Kullanıcı 230061 menüsündeki **Tamamlanan miktar** ve **Toplam bozuk miktar** alanlarını değiştirmek istiyor. Düzenleme ekranındaki etiketler bu isimlerle güncellendi. 230061 bir menü/ekran tanımıdır; satır GUID'si, evrak seri/sıra ve satır numarası ayrıca belirlenir.

## Bulgular

- Hedef API: 192.168.1.184:8094; firma yalnız SBACNC_TEST; hedef DB MikroDesktop_SBACNC_TEST olarak okunup doğrulanır.
- HealthCheck/HealthCheck2 hizmetin çalıştığını bildiriyor, sürüm numarası vermiyor.
- Resmî belgede düzeltme yolu OperasyonTamamlamaFisDuzeltV2 olarak belirtiliyor. GUID+miktarlar, korunmuş iş alanları ve milisaniye hassasiyetinde tam kayıt biçimleri denendi.
- Fiş 8840 / iş emri 0000822 0003 için yöntem mevcut evrak numarasını buluyor ancak kaydetme aşamasında “Operasyon tamamlama evrağı kaydedilemedi!” yanıtı veriyor.
- Süre bilgisi bulunan ayrı fiş 6878 / 0000620 0001 üzerinde de aynı ret görüldü. Dolayısıyla hata yalnız 8840 fişindeki sıfır süreye bağlı olarak açıklanamaz.
- Tam kayıt denemesinde null teknik alanları “null bir sayı değil” hatasına neden oluyor. Bunlar çıkarıldığında önceki kayıt reddi sürüyor. Null alan problemi genel ret için yeterli kök neden değildir.
- Belgedeki eski V1 yolu da tanılama amacıyla incelendi. APILogin başarılı durum bildiriyor ancak V1 düzeltme “Kullanıcı girişi yapılmalıdır” diyor; oturum/cookie bilgisi sunulmuyor. Bu yol üretim koduna alınmadı; geçici izin listesi girdisi kaldırıldı.
- PROGRAM_LOGLARI içinde ilgili tarihte ayrıntılı hata kaydı yok. Sunucunun C$ paylaşımına erişim reddedildi; API dosya günlükleri okunamadı. Başka bir yöntemle bu erişim kontrolü aşılmadı.

## Veri doğrulaması

Bağımsız SQL geri okumalarında iki fişin bütün birim miktarları ve son güncelleme tarihleri ilk değerlerini korudu:

- 8840: tamamlanan 1; bozuk 0; güncelleme 06.11.2026 16:10:32.037.
- 6878: tamamlanan 17; bozuk 0; 4. miktar alanı 2000 olarak korunmuş; güncelleme 11.09.2026 16:08:57.707.

Başarılı düzeltme bildirilmedi. API reddini atlamak için fiş/rota/stok tablolarına doğrudan SQL yazılmadı.

## Açık engel

Kesin ret nedeni henüz belirlenemedi. 192.168.1.184 sunucusundaki Mikro API executable sürümü ve kayıt reddi anının ayrıntılı API günlüğü gerekiyor. Kullanıcıya bu bilgiler soruldu. Günlük görülmeden sürüm, lisans, yetki veya native kaydetme hatasından hangisi olduğu varsayılmamalı.

API işlemi doğrulanınca fiş, rota ve varsa bağlı stok hareketleri birlikte test edilmeli. Kullanıcının iki alan dışında bilgi değişmemesi beklentisi korunmalıdır.

Resmî kaynaklar:
- https://apidocs.mikro.com.tr/apis/operasyon-tamamlama/paths/~1api~1apimethods~1operasyontamamlamafisduzelt/post
- https://apidocs.mikro.com.tr/apis/operasyon-tamamlama/paths/~1api~1apimethods~1operasyontamamlamafisduzeltv2/post
- https://apidocs.mikro.com.tr/install

Tam proje derlemesi başarılı. Bu çalışma sonunda uçtan uca miktar güncellemesi henüz başarılı değildir.
