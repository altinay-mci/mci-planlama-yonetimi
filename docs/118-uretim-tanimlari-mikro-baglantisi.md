# Üretim tanımları — 14 Kasım 2026

Operasyon, operasyon detayı, iş merkezi, iş merkezi grubu, makine ve makine grubu kaydı yerel kayıttan sonra SBACNC_TEST firmasına aktarılır, geri okunarak doğrulanır. Bağlantı hatasında yerel kayıt korunur; tekrar denemeden önce uzaktaki kayıt kontrol edilir. AAAA / ADASD kaydı test firmasında doğrulandı.

Mevcut kart açılırken Mikro değerleri okunur. Yalnız elle değişen iş alanları GUID üzerinden güncellenir. Kaynak değişmişse çakışma bildirilir. Operasyon detayları Mikro’dan listelenebilir ve ayrı düzenlenebilir. Sistem/audit alanları formda düzenlenmez. Resim dosyası yükleme bu kapsamda yoktur.

Resmî alan eşlemeleri: [KayitKaydet](https://apidocs.mikro.com.tr/apis/kayit-kaydet), [Operasyon](https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_operasyonlari), [Detay](https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_operasyon_detaylari), [İş merkezi](https://apidocs.mikro.com.tr/tablo-alan-adlari/is_merkezleri), [Grup](https://apidocs.mikro.com.tr/tablo-alan-adlari/ismerkezi_gruplari), [Makine](https://apidocs.mikro.com.tr/tablo-alan-adlari/makinalar), [Makine grubu](https://apidocs.mikro.com.tr/tablo-alan-adlari/makina_gruplari).

Doğrulama: giriş ve rol testleri, zaman aşımından sonra geri okuma, aynı kaydı tekrar oluşturmama, çakışmayı koruma testleri geçti. Altı menü için işaretli geçici kartlarla gerçek test firması kaydı/geri okuması yapıldı; test kartları silindi ve yerel işlem geri alındı. Maliyet/ara operasyon değişiminde operasyon biriminin korunduğu doğrulandı. GitHub’a gönderim yapılmadı.
