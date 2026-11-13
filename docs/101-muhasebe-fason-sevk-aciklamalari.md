# Muhasebe · fason sevk modülü kaldırıldı

12.11.2026 tarihinde kullanıcı talebiyle son eklenen muhasebe/fason sevk modülü uygulamadan tamamen kaldırıldı.

- Menü, ekran, stil dosyaları, API uçları ve bu modüle özel test betikleri kaldırıldı.
- Üretim planlama ve iş emri izlemedeki mevcut fason takibi korunur.
- Mikro’daki fasona çıkış fişleri, irsaliyeler, açıklamalar ve kilitler değiştirilmedi.
- Yerel ve veritabanındaki denetim kayıtları geçmiş işlemlerin izlenebilmesi için korundu. Bunlar aktif bir modül değildir.

## Önceki testlerin kaydı

SBACNC_TEST üzerindeki 3712 numaralı fişin açıklamaları önceki pilotta güncellenmişti; bu kaldırma işlemi o kayıtları geri almaz. 3787 numaralı fişte yalnız geri alınan işlem denemesi yapılmıştı; açıklamalar kalıcı kaydedilmemişti. Kilitli fişler açılmadı.

Bu belge tarihsel kaldırma kaydıdır; uygulamada muhasebe/fason sevk açıklaması düzenleme özelliği artık bulunmaz.
