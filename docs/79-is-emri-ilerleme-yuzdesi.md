# Seçili iş emrinde operasyon ilerlemesi

12 Kasım 2026

İş emri ve beklenen giriş/fason sevkleri pencerelerinin sağ üstüne seçili iş emri için ilerleme kartı eklendi. Kartta iş emri kodu, yüzde/çubuk, tamamlanan/toplam operasyon ve devam eden veya bekleyen ilk aşama yer alır. İş emri sekmesi değiştirilince kart aynı seçime geçer.

Yüzde her rota satırındaki fişlerle tamamlanan adet / planlanan adet oranının eşit ağırlıklı ortalamasıdır. Her oran 0–100 aralığına sınırlandırılır; 1 ondalık basamak aşağı yuvarlanır. Farklı operasyonların adetleri tek bir üretilmiş ürün toplamı sayılmaz. Bozuk adetleri ayrıca yüzdeye eklenmez. Yalnız kapalı bayrağı olması tamamlama sayılmaz. Rota yoksa, plan miktarı sıfır/geçersizse yüzde yerine kontrol mesajı gösterilir. Bu yüzde süre ağırlıklı kapasite ilerlemesi veya son mamul stok giriş oranı değildir; kartta hesap temeli belirtilir.

Kontroller: pnpm build, test-planning-progress.mjs. Eşit ağırlık, farklı plan miktarı, parçalı fiş, sıfır/eksik rota, fazla üretim sınırı, fişsiz kapalı operasyon kontrolleri geçti. Gerçek iş emri örneği API üzerinden salt okunur kontrol edildi. Mikro kayıtlarına yazılmadı. Tarayıcı görsel kontrolü yapılmadı.
