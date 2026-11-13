# Çap gösterimi düzeltmesi ve ürün silme

8 Kasım 2026. Kullanıcının iki talebi tamamlandı: `2,5.000` çap gösterimini Excel ve uygulamada düzeltme; Aktif/Pasif yanında ürün silme ekleme.

## Çap ve sipariş kodları

- PDM'nin **M MF Mak. Klv** sayfasında 49 ürünün D hücresi `2,5.000` → **`2.500`** yapıldı. Aynı ürünlerin E sipariş kodları, mevcut aile kısa kodu korunarak `1262 2.500` gibi güncellendi.
- D'yi okuyan iki temel Y çap eşleme formülünün karşılaştırma metni de `2.500` yapıldı. E hücrelerinde bulunan mevcut CONCATENATE/shared formülleri korundu; kayıtlı sonuçları yeni sipariş koduyla güncellendi. Sabit E hücreleri sabit kaldı.
- Üretim kodları (ör. `180657032080002,5`), article kodları ve aile kısa kodları değiştirilmedi. Kullanıcı isteği çap gösterimi içindir, üretim kodunun ondalıklı bileşeni değildir.
- Kaynak dosya yerinde güncellendi: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx`. Aynı düzeltilmiş dosya `outputs/pdm-diameter-20261108/Product Data Management.xlsx` altında da var.
- Önceki Excel `.local/backups/Product Data Management.before-diameter-20261108.xlsx` olarak saklandı. Düzeltme öncesi hash `39c9c8423e49bae0fc5bd6fb999aad4112e7d0d70a4c4819a136f57e05d73b6a`; sonraki hash **`f42188ea68ec7bf67211f323ab322678442b3d62d115828b8b5a075e9b3a512b`**.
- Aktarım sonrası dosyanın artık değişmediğini belirten 09 numaralı belge, ilk aktarım anını anlatır. Bu kullanıcı onaylı düzeltme dosyanın sonraki sürümüdür.

Spreadsheet Artifact Tool ile hedef değerler hazırlandı, hesaplandı ve düzeltilmiş C/D/E görünümü kontrol edildi. Büyük kaynak dosyayı yeniden yazarak ilgisiz özellikleri değiştirmemek için yalnız onaylı hücreler özgün OOXML paketine birleştirildi. Doğrulama: **49 D + 49 E + 2 Y = 100 hücre** değişti; hücre stilleri ve diğer hücre XML'leri aynı; diğer 5 sayfa, biçimler, formüller ve diğer ZIP üyeleri birebir aynı. XLSX ZIP/CRC kontrolü geçti. Excel uygulamasında tam yeniden hesaplama testi yapılmış sayılmaz; formül metinleri ve kayıtlı sonuçlar incelendi.

Uygulamada aynı 49 ürün tek transaction/yazma kilidi altında düzeltildi. Önce SQL COPY_ONLY/CHECKSUM yedeği alındı: `C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\Backup\MciProductPilot-before-diameter-1794129802923.bak`. Her ürünün revision değeri artırıldı ve DIAMETER_FORMAT_CORRECTED kaydı eklendi. Aktarım anındaki 41 ham kaynak alanı audit kanıtı olarak korunur; kaynak bölümündeki düzeltme notu eski/yeni gösterimi açıklar. Güncel ürün alanları ve Excel çıktısı **2.500** kullanır.

Doğrulamalar:

- Düzeltilmiş Excel'den yeniden çıkarım: 12.757 ürün, 49 yeni çap/sipariş gösterimi; D alanında `2,5.000` kalan ürün **0**.
- SQL'de aynı eski gösterimden **0**, düzeltme kaydı taşıyan **49** ürün.
- Canlı Excel indirme: `180657032080002,5` üretim kodu korundu; D=`2.500`, E=`1262 2.500` doğrulandı.
- 12.757 ürünün güncel kod/ad/kimlik/teknik bilgileri, ham kaynakları ve onaylı çap düzeltmeleri yeniden karşılaştırıldı. Kısa kod kontrol raporu hâlâ 2 ortak kod/20 ürün ve 10 aile/104 ürün, toplam 124 kayıttır.

## Ürün silme

- Ürün ayrıntısında **Planlama** rolüne Aktif/Pasif yanında **Sil** düğmesi eklendi.
- Onay penceresi üretim kodunu/adını gösterir. Kullanıcı **Ürünü sil** düğmesine basana kadar silinmez; Vazgeç ve Escape ile kapanır.
- `DELETE /api/products/:id`, revision doğrulaması ve sunucuda Planlama kontrolü uygular. Ar-Ge 403, değişmiş kayıt 409, bulunmayan ürün 404 alır.
- Silme transaction içindedir. Ürün kaydı kaldırılır; eski audit satırlarının ürün FK'sı boşaltılır ve PRODUCT_DELETED kaydı eklenir. Aile tahsisi/algoritmalar korunur. Eski batch yanıtının silinen ürünü geri döndürmemesi için ilgili idempotency önbelleği temizlenir.
- API CORS DELETE'e izin verir. Yerel pilot rol başlığı mevcut pilot yaklaşımıdır; kullanıcı kimlik doğrulaması ve LAN yayını ayrıca tamamlanacak.
- 14 gerçek SQL test grubu geçti. Ek test, Ar-Ge reddini, revision kontrolünü, silme sonrası aramada/ayrıntıda bulunmamayı, audit kaydını ve eski istek anahtarının silinen ürünü geri döndürmemesini doğruladı. Test yalnız MciProductTest içindeydi.
- DELETE HTTP yolu 403/404 ile doğrulandı; gerçek PDM ürünlerine test silmesi uygulanmadı. İçe aktarılan PDM kayıtlarına test silmesi uygulanmadı; son sağlık kontrolünde toplam 12.760 ürün görüldü (kullanım sırasında yeni kayıtlar eklenebilir). Üretim derlemesi başarılı; görsel tarayıcı testi önceki izin/politika kısıtı nedeniyle yapılmadı.

Açık sayfanın yeni düğme ve güncel ürün bilgilerini alması için yenilenmesi gerekir.

