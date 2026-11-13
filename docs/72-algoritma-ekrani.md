# Algoritma ekranının sadeleştirilmesi

12 Kasım 2026

- Varsayılan listede aktif algoritmalar gösterilir. Arama ve taslak/eski sürüm filtresi eklendi.
- Yeni algoritma açarken örnek alınacak aktif tanım kullanıcı tarafından seçilir; ilk kayıt sessizce kopyalanmaz.
- Düzenleme altı adıma bölündü: Tanım ve ürün ailesi, Kod parçaları, Form ve kanal, Çap ve hatve, Ürün adları, Kontrol ve kaydet.
- Her adımda açıklama, adım numarası, Geri / Devam düğmeleri bulunur.
- Ürün ailesi alanları virgülle teknik anahtar yazmak yerine kod parçalarının adlarıyla kutucuklardan seçilir.
- Alan kimlikleri Gelişmiş bölümüne taşındı. Mevcut veri yapısı ve sunucu doğrulaması korunur.
- Kontrolde kod parçalarının ilk seçenek/ilk çap değerleriyle yapısal örneği gösterilir. Bu örnek gerçek ürün oluşturma veya tüm kombinasyonların uyumluluk doğrulaması değildir.
- Kaydet yalnız son adımda kullanılabilir. Kaydetme sonrası taslaklar görünür olur; aktivasyon ayrı kullanıcı işlemidir.
- Mevcut algoritma kayıtlarına ve ürünlere veri yazılmadı. Yalnız frontend değiştirildi.

Kontrol: TypeScript ve Vite build başarılı. Yerel HTTP ve ekip HTTPS hizmeti doğrulandı. Tarayıcıda görsel/etkileşim kontrolü yapılmadı.
