# Kaldırıldı: ortak üretim şablonları

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.

ProductionTemplate ve templateId eski migration uyumluluğu için boş/pasif şema olarak korunur. 1794000008000 migration bağlantıları kaldırır ve eski tanımları ChangeLog içindeki SHARED_TEMPLATES_REMOVED kaydında arşivler. Rota içerikleri değişmez; bağlı rota revision değerleri eski ekranları geçersiz kılmak için artırılır. Şablon uygulama API ucu ve arayüzü kaldırılmıştır.

Yerel geri dönüş snapshot: .local/remove-sharing-before.json. Geçişte 1 şablon arşivlendi; 8 rota ve tüm ürün/kart/reçete satırları doğrulanarak korundu. Ayrı SQL test veritabanında farklı yarı mamul ve farklı mamul rotalarının bağımsız değiştiği, HTTP testinde kaldırılan ucun 404 döndüğü doğrulandı. Derleme geçti. Yeni ortaklık tasarımı kullanıcıyla yeniden ele alınacak.
