# Koyu tema alternatifleri, okunabilir yazılar ve özet kartı filtreleri

10 Kasım 2026 — Uygulandı.

## Görünüm

Sağ üstteki Tema alanından üç koyu alternatif seçilir:

| Tema | Zemin | Vurgu |
| --- | --- | --- |
| Grafit (başlangıç) | Antrasit | Açık yeşil |
| Gece | Koyu lacivert | Açık mavi |
| MCI Turuncu | Siyaha yakın | Turuncu |

Önceki görünüm için Açık seçeneği de korunur. Yazı boyutu Normal / Büyük olarak seçilir; başlangıç Büyük'tür. Seçimler tarayıcı localStorage alanında saklanır, veritabanına veya diğer ekip üyelerinin tarayıcılarına uygulanmaz. Tarayıcı depolamasına izin verilmezse görünüm o oturumda çalışır. Logo orijinal dosyadan gösterilmeye devam eder.

Koyu görünüm; ana sayfa, ürün tablosu, ürün oluşturma, algoritma alanları, reçete/rota penceresi, ürün kartları ve görsel şemaya uygulanır. Büyük görünümde eski çok küçük yazılar en az 13 px olacak şekilde büyütülür; ürün isimleri, alanlar ve düğmeler ayrıca uyarlanır. Mobilde simge menüsü korunur; uzun tablolarda yatay kaydırma kullanılabilir. Rota alanındaki yerleşim ve bağımsız kaydırılan düzenleme paneli korunur.

Giriş sayfası ayrı LAN kapısıdır; bu değişiklikte giriş sayfası teması değiştirilmedi.

## Özet kartı filtreleri

Ürün listesi üzerindeki Toplam ürün / Standart ürün / Özel ürün / Bilgisi eksik kartları artık düğmedir. Kart seçimi aramayı, aktif/pasif filtresini ve sayfayı sıfırlar. Böylece kartın ifade ettiği ürün kümesi gösterilir. Toplam kartı tüm türleri açar; diğerleri ilgili tür veya eksik bilgi filtresini seçer. Seçim görsel ve aria-pressed ile belirtilir. Tür düğmeleri sonradan eksik bilgi filtresiyle birlikte kullanılabilir.

Bilgisi eksik filtresi ayrıca görünür bir etiketle belirtilir ve Filtreyi kaldır ile kapatılabilir. Excel çıktısı aynı filtre parametrelerini kullanır. Üst kart sayıları genel toplamları gösterir; tablo başlığındaki sayı etkin filtrelerin toplamıdır.

## Teknik bakım

Palet ve etkileşim kuralları apps/web/src/appearance.css içindedir. Eski stil dosyaları açık görünüm için korunur. scripts/generate-appearance.mjs, mevcut stil kurallarından renk ve büyük yazı katmanını üretir; medya koşulları korunur. apps/web/src/appearance-generated.css üretilmiş dosyadır. Web build/dev başlatılırken otomatik yenilenir. Yeni özel etkileşim renkleri appearance.css içine eklenmelidir.

## Doğrulama

- TypeScript ve üretim derlemesi geçti.
- 40 arayüz/model testi geçti; görünüm ayarları, filtre sıfırlama ve üç palette metin/düğme kontrastı dahil.
- Ana ve ikincil metinlerin dört temel zemin üzerindeki kontrastı ve birincil düğme metni en az 4,5:1 olarak test edildi. Bu, tüm uygulama için kapsamlı erişilebilirlik denetimi değildir.
- Gerçek yerel API'de toplam 29 / standart 28 / özel 1 / bilgisi eksik 29 filtreleri ve dönen satırların uygunluğu doğrulandı. Bunlar kontrol anındaki sayılardır.
- Yerel ağ HTTPS, oturum, yetki ve CSRF kontrolleri geçti. Ürün/veritabanı kaydı değiştirilmedi.
- Tarayıcıda görsel doğrulama yapılmadı; ekip ekranı değerlendirmesi bekleniyor.

Açık ekip tarayıcılarında Ctrl+F5 ile yenileyin. Tema ve yazı boyutu sağ üsttedir.
