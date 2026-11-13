# Stok engelinin kapsamı

Kullanıcının son kararı: mamul iş emrinde yarı mamul, yarı mamul iş emrinde Blank kullanılabilir stoku kontrol edilir. Blank iş emrinde hammadde stoğu için engel uygulanmaz.

Kontrol önizleme, onay ve aktifleştirme adımlarında sunucuda geçerlidir. Eksik miktar uyarıyla gösterilir. Diğer açık/planlanan iş emirlerine ayrılan tüketilmemiş miktarlar kullanılabilir stoktan düşülür; aktifleştirilen iş emrinin kendi rezervasyonu ayrıca düşülmez. Ekrandaki hızlı adet alanları aynı aşama ayrımını kullanır.

Doğrulama: test-production-stock-guard.mjs testine yarı mamul–Blank yetersizliği, tam yeterlilik ve Blank için hammadde kontrolünün atlandığı senaryolar eklendi; tam derleme başarılı.
