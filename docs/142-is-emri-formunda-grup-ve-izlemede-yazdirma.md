# İş emri formunda üretim yeri ve yazdırma

MCI0000023 0001 kontrolünde K/BK01, HT/BI01 ve CG/BP01 bağlantıları Mikro'da kayıtlıydı. Makine henüz planlanmadığı için native merkez alanı boştu. PDF sorgusu yalnız merkez alanını okuduğundan grup görünmüyordu.

Form sorgusu operasyon kodu ve operasyon detay satırı bağlantısıyla merkez grubunu da okur. PDF ve HTML önizlemede grup kodu/adı, atanmış merkez ve makine gösterilir. Grup varsa fakat merkez atanmamışsa “Makine ataması bekliyor” yazılır. Üretim yeri bağlantısı da yoksa boş bırakılmaz, “Üretim yeri tanımlanmamış” gösterilir. İş emri verileri veya makine atamaları değiştirilmez.

İş emri izlemenin seçili iş emri paneline “İş emrini yazdır” düğmesi eklendi. Planlanan, aktif ve kapalı iş emirlerinde kullanılabilir. Seçili iş emrinin form önizlemesini açar; buradan Yazdır veya PDF indir kullanılabilir. Yazdırma üretim bildirimi oluşturmaz. Okuma sırasında geçici Mikro oturum çakışması olursa sınırlı sayıda yeniden okuma denenir.

Kontroller: API/web TypeScript ve Vite, PDF yer metni senaryoları (grup, merkez, atanmış merkez+grup ve eksik tanım), yazdırma düğmesinin seçili iş emri etiketi. MCI0000023 0001'in gerçek verileriyle oluşturulan PDF tek sayfa olarak render edilip incelendi; üç grup adı ve atama bekleme bilgisi görünür. Mikro'ya yazma yapılmadı. GitHub'a gönderilmedi.
