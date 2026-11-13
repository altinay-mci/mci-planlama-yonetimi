# Ürün şeması: iş emri ve operasyon izleme

11 Kasım 2026

Ürün şemasında başlangıç görünümü Blank → yarı mamul → mamuldür. Hammadde başlangıçlı görünüm ayrıca seçilebilir. Her üretim kartındaki **İş emirleri / Tamamlama** düğmesi ayrı bir pencere açar.

Varsayılan olarak Mikro durum değeri 1 olan aktif iş emirleri gösterilir. Planlanan (0) iş emirleri isteğe bağlı eklenir; kapalı (2) emirler bu listede yer almaz. Ürün bağlantısı, iş emrinin üretilecek malzemeleri veya rota planındaki ürün kodu üzerinden kurulur.

Her operasyonda aşama, operasyon, iş merkezi, makine, planlanan miktar, fişlerle tamamlanan miktar, bozuk miktar ve kalan miktar görünür. Kalan = max(planlanan − tamamlanan, 0). Bozuk miktar ayrıca gösterilir; tamamlanan miktardan ikinci kez düşülmez.

Tamamlama fişleri rota planının GUID alanına bağlanır; iş emri ve ürün kodu da aynı olmalıdır. Eşleşmeyen fişler ayrı gösterilir ve otomatik olarak başka operasyona eklenmez. Rota kaydı toplamı ile fiş toplamı farklıysa uyarı gösterilir. Ardışık operasyonların tamamlanan adetleri toplam mamul üretimi olarak toplanmaz.

Fiş detayında seri/sıra/satır, aşama, operasyon, başlangıç-bitiş zamanı, tamamlanan/bozuk miktar, iş merkezi, personel kodu, firma/şube ve açıklama bulunur. İptal edilmiş kayıtlar hariçtir. Okumalar Mikro API üzerinden SBACNC_TEST hedef doğrulamasıyla yapılır; bu özellik Mikro kayıtlarını değiştirmez.

## İncelenen kaynaklar

- [Mikro operasyon tamamlama tablosu](https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_operasyon_hareketleri)
- Yerel test firmasındaki URETIM_ROTA_PLANLARI, URETIM_OPERASYON_HAREKETLERI, ISEMIRLERI ve iş merkezi alanları API üzerinden doğrulandı.
- BiMIS Üretim İzleme → Ürün Sorgulama incelendi. 180747132080006 mamulünde 3, 7470-32080006 yarı mamulünde 2 aktif iş emri; HL-BL-HSS-M06 Blank'ında aktif emir bulunmuyor.

## Doğrulama

- Uygulama derlemesi başarılı.
- scripts/test-planning-progress.mjs: kısmi fişlerin toplanması, operasyonların ayrılması, GUID normalizasyonu, farklı iş emrinin dışlanması, eşleşmeyen fişler ve miktar uyuşmazlığı kontrolleri geçti.
- 7470-32080006 için iki aktif iş emri, her birinde 6 rota operasyonu; toplam 52 fiş satırı eşleşti, eşleşmeyen satır yok.
- Yerel tarayıcı görsel kontrolü kayıtlı tarayıcı izin politikası tarafından engellendi; görsel doğrulama tamamlanmadı.

Ay bazında satış penceresi ve iş emri açma/kapatma onay akışı bu doğrulamanın kapsamına dahil değildir; bu belge bunların tamamlandığı anlamına gelmez.
