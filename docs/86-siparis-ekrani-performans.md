# Sipariş ekranı donma incelemesi

12.11.2026 test kaynağı: 16.884 ürün, 190 sipariş, 290 hesap satırı, yaklaşık 6,34 MB API cevabı. Yerel okuma 110 ms, ihtiyaç hesabı 16 ms, eski ekran arama döngüsü 694 ms ölçüldü. Bu ölçüm tarayıcı profili değildir; aynı yardımcı fonksiyonların Node ortamında çalıştırılmasıdır.

Ürün kodu haritaları ve reçete bağlantı kümeleri WeakMap ile aynı veri dizisi için bir kez hazırlanır. Ortak plan bağlantıları önbelleğe alınır. Aynı karşılaştırma 188 ms'ye indi. Ekranın tamamı yerine sayfada 20 sipariş çizilir; filtreler ve toplam hesap tüm 190 siparişi kullanmaya devam eder. Adet girişinden sonra her defasında 6 MB cevabı tekrar getiren otomatik sunucu hesap çağrısı kaldırıldı; anlık hesap aynı motorla yerelde yapılır. Oluşturma ve onay aşamalarında sunucu doğrulaması korunur. Kaydırma konumu yazımı 150 ms aralığa alındı.

Tarayıcıda donmanın kesin olarak giderildiği henüz doğrulanmadı. Testler: order-status, order-plan-scope ve web derlemesi başarılı.
