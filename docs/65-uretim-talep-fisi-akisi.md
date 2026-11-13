# Üretim talep fişi akışı

Kullanıcının gösterdiği Mikro menüleri:
- 233150: Üretim Talep Fişi
- 230039: Üretim Talep Fişinden İş Emri Oluşturma ve İzleme
- 230070: Planlanmış İş Emri Operasyonları
- 230071: Aktif İş Emri Operasyonları

Uygulanan:
Sipariş izleme / İncele-Planla içinde Üretim talep fişi düğmesi. Ürün, değiştirilebilir miktar, depo, talep ve teslim tarihi; önizleme ve ayrı Planlama onayı. API UretimTalepKaydetV2, MCI evrak serisi, tek ürün satırı. Evrak sıra numarası Mikro'ya bırakılır. Benzersiz belge referansı ile fiş tekrar okunur; ürün, miktar, depo ve tekillik doğrulanır. Belirsiz sonuçlar otomatik tekrar gönderilmez. Aynı ürünün planlanmamış açık talebi varsa yeni fiş engellenir. Kaynak değişirse onay geçersizdir. Talepler stok veya beklenen aktif üretim diye hesaba eklenmez.

Talep listesi Mikro'dan okunur. ISEMIRLERI.is_BaglantiTipi=2 ve is_Baglanti_uid=utl_Guid ilişkisiyle bağlı iş emirlerinin planlı/aktif/kapalı durumu gösterilir. Bu ilişki resmi belgelerde ve mevcut test kayıtlarında doğrulanmıştır.

Eski doğrudan iş emri açma önizlemesi ve eski open onayları engellendi. Veriler silinmedi.

Henüz tamamlanmayan:
230039 menüsünün talebi planlanan iş emrine aktarma işleminin API karşılığı ve 230070 aktifleştirme yan etkileri doğrulanmadı. UretimIsEmriOlusturV2 dokümanındaki ürün/miktar girdileri talep UID, planlı durum veya aktarım seçeneklerini içermiyor. Generic KayitKaydet ile durum alanını değiştirmek bu menülerin bütün işlemlerini garanti etmez. Bu iki geçiş için etkin düğme sunulmadı; formda eksiklik açıkça belirtilir. Mikro çözüm ortağından desteklenen API/payload veya aynı test fişinde menü geçişlerinin kontrollü doğrulanması gerekiyor.

Doğrulama: pnpm build; test-production-requests.mjs; test-planning-jobs.mjs. Gerçek talep fişi veya iş emri gönderilmedi. UI tarayıcı görsel doğrulaması yapılmadı. Test kopyası henüz güncellenmedi; WMS erişimi ayrı bekleyen konudur.

Kaynaklar:
https://apidocs.mikro.com.tr/apis/uretim
https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_talepleri
https://apidocs.mikro.com.tr/tablo-alan-adlari/isemirleri
