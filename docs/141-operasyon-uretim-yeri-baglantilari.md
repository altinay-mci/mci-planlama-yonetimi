# Operasyon üretim yerleri

Üretim tanımları ekranındaki sekme “Operasyon üretim yerleri” olarak sadeleştirildi. “Detay adı” girişi ve “Kayıtlı operasyon detayı” seçicisi kaldırıldı.

Operasyon seçildiğinde kayıtlı bağlantı yüklenir. Üretim yeri türünde hem **İş merkezi** hem **İş merkezi grubu** seçilebilir; bir tür zorunlu tutulmaz. Mevcut bağlantılar merkez/grup kodu ve adıyla listelenir. Birden fazla bağlantı varsa listeden Düzenle ile açılır. Yeni bağlantı, silme ve Mikro aktarımı korunur.

Mikro kayıt kimlikleri ve mevcut açıklamalar silinmez veya topluca değiştirilmez. Yeni bağlantının API uyumluluğu için gereken etiketi uygulama üretir; kullanıcıdan açıklama istenmez. Yerel sürüm ve Mikro baseline kontrolüyle mevcut kayıt güncellenir. Hazırlık ve işlem süreleri ürün reçetesinden gelir. Grup bağlantısı makine atamasını planlamaya bırakır; doğrudan merkez bağlantısı ise seçilen merkezle plan oluşturur.

Kontroller: web TypeScript/Vite derlemesi, `test-operation-place-list.mjs` ile karma merkez/grup görünümü ve eski etiketlerin gösterilmemesi, `test-operation-location-policy.mjs` ile hem doğrudan merkez hem grup planı, `route-selection.test.mjs` ile ürün sürelerinin korunması.

GitHub'a gönderim yapılmadı.
