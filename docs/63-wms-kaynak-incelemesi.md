# Stok kaynağı ve 0000866 0001 iş emri incelemesi

11 Kasım 2026, mevcut Mikro API üzerinden yalnız SELECT sorguları ile doğrulandı.

- Uygulamanın okuma hedefi: MikroDesktop_SBACNC_TEST.
- ST-BL-HSS-M04-DIN 376 için aynı stok hareketleri sorgusu testte 152, MikroDesktop_SBACNC içinde 502 döndürüyor. Dolayısıyla bu örnekte 350 farkı siparişlere dağıtımdan kaynaklanmıyor; kaynak veritabanları farklı.
- 0000866 0001 testte ISEMIRLERI ve URETIM_MALZEME_PLANLAMA tablolarında yok.
- Güncel SBACNC içinde iş emri aktif (is_EmriDurumu=1), iptal değil. Çıktı 7670-22180004-HC, upl_uretim_tuket=1, miktar 1650. Blank tüketim satırı ST-BL-HSS-M04-DIN 376, 1650.
- Güncel kaynakta bu iş emri ve yarı mamul koduna ait stok hareketi bulunamadı. Operasyon tamamlama fişleri ayrıca doğrulanmalıdır.
- Sunucuda BSK_WMS veritabanı var. Mevcut MikroApiLoginForSelect hesabının bu veritabanında sys.objects okuması erişim reddi döndürdü. Erişim engeli aşılmaya çalışılmadı. Kimlik 4815/7302, raf 102.A1.05.010/017 ve miktarlar 152/350 henüz kaynak tablolardan doğrulanamadı.

Gerekli kararlar:
1. Okumaların güncel SBACNC'ye geçirilmesi mi, test kopyasının güncellenmesi mi?
2. WMS için yetkili yönetici tarafından gerekli tablolara salt okunur izin veya ayrı WMS API sağlanması.

Mikro stok toplamının 502 çıkması WMS entegrasyonunun tamamlandığı anlamına gelmez. Gerçek kimlik/alan/göz kaynakları ve rezervasyon kuralları doğrulanmadan WMS olarak bağlanmayacak. Hiçbir ERP/WMS kaydı değiştirilmedi; uygulamanın okuma/yazma hedefleri değiştirilmedi.
