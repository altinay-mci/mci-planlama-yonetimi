# Aksiyon panosunda ihtiyaç kaynakları

13.11.2026

Her aksiyon kartı, hesaplamanın kendi allocation kayıtlarından kaynak siparişleri ve açık iş emirlerini gösterir. Sipariş kaynaklarında numara, müşteri ve ürün; iş emri kaynaklarında numara ve iş emrinde üretilen ürün gösterilir. Bu karta ait brüt ihtiyaç ve stok/beklenen giriş sonrası net ihtiyaç ayrı yazılır. İş emri kaynakları, alt seviyelere taşınan `job:` kimliğiyle korunur; sipariş bulunmaması tek başına kaynaksız ihtiyaç anlamına gelmez.

Minimum Blank stok tamamlama miktarı ayrı kaynak olarak gösterilir. Parti/minimum iş emri kaynaklı fazlalık ayrıca belirtilir. Eski pano kaydında kaynak alanı bulunmuyorsa yanıltıcı “0 bağlı sipariş” yerine yenileme bilgisi gösterilir. Arama alanı kaynak iş emri numarası ve kaynak ürün kodunu da kapsar. En erken termin hem sipariş hem iş emri kaynaklarından hesaplanır.

İş emri numarası salt okunur operasyon/fiş diyaloğunu açar. İstek hem üretilen ürün kodunu hem iş emri numarasını taşır. İş emri daha sonra kapansa dahi mevcut detay uç noktası kapalı kaydı okuyabilir. Başka bir açık iş emrine sessizce geçilmez. İş emri oluşturma, planlama veya işleme alma düğmesi eklenmedi.

API/web derlemeleri, aksiyon hesap testleri ve kaynak kartı React sunucu render testi geçti. Kaynak iş emrinden doğan 23 adet ihtiyacın mamul, yarı mamul ve Blank seviyelerine taşınması; müşteri siparişleri ve mevcut zamanlı bildirim davranışları test edildi. Bu değişiklik Mikro kayıtlarını değiştirmez.
