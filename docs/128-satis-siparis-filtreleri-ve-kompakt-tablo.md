# Sipariş durumu: kompakt tablo ve sütun filtreleri

Sipariş durumu ekranı tüm filtrelenmiş siparişleri tek tabloda gösterir. Sayfalama yoktur; tablo içinde kaydırılır ve sütun başlıkları sabit kalır.

- Her sütunda arama, çoklu değer seçimi, sıralama ve filtre temizleme bulunur. Sütunlar birlikte filtrelenir.
- Miktar sütunlarında alt/üst sınır; fason sütununda gerçek çıkış tarihi ve geçen takvim günü; üretimde yüzde ve mevcut operasyon filtresi vardır.
- Mamul ve yarı mamul hücrelerinde siparişe ayrılan miktar ile toplam stok ayrı gösterilir. Kaplamasız mamul payı ayrıca belirtilir.
- Fason hücresi beklenen sipariş payını, iş emrini, gerçek çıkış fişlerinin tarihlerini ve İstanbul tarihine göre geçen günleri gösterir. Çıkış fişi bulunmayan kayıtlar sevk bekliyor olarak işaretlenir; tarih üretilmez.
- Üretim hücresinde siparişe ayrılan miktar, iş emri, genel ilerleme ve operasyon yüzdeleri bulunur. Planlanan işler ayrılır; bilinmeyen ilerleme sıfır olarak gösterilmez.
- Sütun genişlikleri ve gizleme ayarları kullanıcıya özel korunur. Ekrana sığdır işlemi görünür sütunları mevcut alana göre ayarlar.

Bu değişiklik ihtiyaç hesaplama veya Mikro kayıtlarını değiştirmez. Veri yenileme Mikro'dan okuma yapar.

Doğrulama: web/API TypeScript derlemeleri; `test-sales-excel-filters.mjs`, `test-sales-operations.mjs`, `test-sales-view-preferences.mjs`; üretim web derlemesi. Filtre testleri sıfır/bilinmeyen ilerlemeyi, tarih/gün tutarlılığını ve 51 satırın sayfalamasız görünmesini kapsar.
