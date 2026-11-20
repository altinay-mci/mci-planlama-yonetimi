# STI serisi, tolerans 40 ve DIN 8140

- Yalnız M ailesine katalog serisi **8 · STI Serisi** eklendi. Standart ürün adı **Helicoil Makine Kılavuzu**, İngilizce karşılığı **Helicoil Machine Taps** ile başlar. Diğer özellikler mevcut ad şablonundan gelir. Özel üründe katalog seçilmemesi kuralı korunur.
- M, MF, UNC ve UNF ailelerine **40 · 6H Mod** toleransı ve **5 · DIN 8140** seçeneği eklendi. Mevcut **06 · 6H Mod** dahil önceki kodlar korunur; seçenek düğmelerinde kodları ayrı gösterilir.
- BSP ve UNJF algoritmaları değiştirilmez. STI serisi MF, UNC ve UNF ailelerine eklenmez.
- Yeni katalog serisinin Türkçe/İngilizce ürün türü açıklamaları seri seçeneğinde saklanır. Ürün adı, Mikro kullanıcı alanları ve Excel dışa aktarımındaki kılavuz türü aynı açıklamayı kullanır.
- DIN 8140, Blank kod kuralına eklenir: örneğin `ST-BL-HSS-M12-D8140`. Diğer normlar ve mevcut kart kodları korunur.

Yerel mevcut kurulum için `node scripts/apply-sti-catalog-options.mjs` önce yalnız değişiklik planını gösterir; `--apply` yeni algoritma sürümlerini oluşturup aktif eder. Eski sürümler ve eski ürünlerin algoritma bağlantıları korunur. Eski ayarlar `.local/backups/sti-catalog-*` altında yedeklenir. Ürün tablosu önce/sonra SHA-256 özetiyle karşılaştırılır. Bu işlem Mikro'ya ürün kaydı göndermez.

Kontroller: çekirdek testleri, `node scripts/test-sti-user-fields.mjs`, API ve web TypeScript derlemeleri; mevcut kurulumda aktif sürümler ve örnek ürün önizlemesi. Dört aile için çalışan API üzerinde ürün kaydı oluşturmadan önizleme doğrulandı; mevcut 12.998 ürün korunmuştur.
