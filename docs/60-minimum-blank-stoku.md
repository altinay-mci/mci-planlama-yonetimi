# Bağımsız minimum Blank stoku

Planlama onayıyla minimum iş emri adedinden ayrı, Blank kodu bazında yerel minimum stok tanımı eklendi. Varsayılan 0; mevcut kayıtlara sayı atanmadı. Minimum adetler ekranında Blank seçilerek kaydedilir.

Siparişlerin doğurduğu Blank ihtiyaçları topluca dağıtıldıktan sonra stok tamamlama = max(0, minimum stok - kalan kullanılabilir stok - ayrılmamış beklenen giriş). Bu miktar net üretim ihtiyacına eklenir; minimum iş emri adedi sonra uygulanır. Üretim miktarı hammadde ihtiyacına yansır. Ortak Blank için stok tamamlama bir kez hesaplanır, ilk ilgili siparişin üretim önerisi payına dahil edilir; ürün toplamı ayrıca gösterilir. Sipariş zincirinde ihtiyaç oluşmayan bağımsız Blankler için otomatik stok yenileme yapılmaz.

Örnek: ihtiyaç 23, stok 30, hedef 20 -> tamamlama 13. Beklenen giriş 15 varsa üretim gerekmez. Minimum parti 50 ise 50 önerilir. Manuel üretim 5 seçilirse 8 eksik gösterilir.

Doğrulama: tam derleme, mevcut hesap testleri ve yeni stok tamamlama testleri başarılı. Mikro'ya iş emri gönderilmedi.
