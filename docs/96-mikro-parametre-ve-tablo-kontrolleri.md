# Mikro parametre ve operasyon tablosu kontrolleri

12.11.2026

- Yerel MikroFly istemcisi SBACNC_TEST firmasına açık. Ekran başlığı 17.07c, dosya sürümü 17.7.3.46266. Bu, 192.168.1.184 sunucusundaki API executable sürümünü kanıtlamaz.
- Yerel bilgisayarda Mikro Desktop API hizmeti tespit edilmedi. API hizmeti uzak sunucudadır. Daha önce sunucu dosya paylaşımına erişim reddedilmiştir.
- MikroFly menü aramasında 091400 ve “program akış” için sonuç yok. “parametre” aramasında genel parametre menüleri listeleniyor, ancak 091400/504080 bulunmuyor. Genel Ayarlar penceresi incelenip Vazgeç ile hiçbir ayar kaydedilmeden kapatıldı. Üretim parametresi 17'nin değeri doğrulanamadı ve değiştirilmedi.
- URETIM_OPERASYON_HAREKETLERI tablosunda iptal edilmemiş 8773 satır, kilitli 0 satır ve boş rota UID'si 0 satır var.
- Rota kaydı bulunmayan veya rota iş emri/ürün koduyla uyuşmayan 35 satır var. Bu ayrı bir veri bulgusudur; API reddinin nedeni olduğu doğrulanmadı.
- Test fişleri 8840 ve 6878'in rota UID, iş emri, ürün, operasyon ve aşaması eşleşiyor.
- Fiş 8840 için son dar kapsamlı istek yalnız OpT_Guid, OpT_TamamlananMiktar ve OpT_BozukMiktar içerdi. Yanıt HTTP 200 içindeki result.StatusCode=400, IsError=true, Data=null ve aynı genel ErrorMessage oldu. Gizlenmiş ek Data hata ayrıntısı yok. Bağımsız geri okumada miktarlar değişmedi.
- Doğrudan SQL ile fiş, rota veya stok değiştirilmedi. Hatanın giderildiği iddia edilemez.

Devam için kullanıcıdan 091400 üretim parametresi 17'nin tam adı/değeri, uzak Mikro API dosya sürümü ve 504080 istek/sonuç log ayarlarının değerleri istendi. Uzak API hata günlüğü gerekli olabilir.

Kullanıcının son paylaştığı ekran görüntüsünde 17. parametre “Operasyon tamamlama evrağında planlanan rotanın dışına çıkılamasın”; değer hücresi kırmızı çarpıdır (görselde kapalı). Bu bilgi API kaydetme hatasının nedenini tek başına doğrulamaz. “Kapatıyorum” yanıtının hangi ayara ait olduğu açık olmadığından uzak API sürümü ve log ayarları doğrulanmış sayılmadı. Tarafımızdan parametre değişikliği yapılmadı.

Aynı çalışma sırasında kullanıcının ek isteği olan sipariş sütun filtreleri tamamlandı; ayrıntılar docs/95-siparis-sutun-filtreleri.md dosyasında.
