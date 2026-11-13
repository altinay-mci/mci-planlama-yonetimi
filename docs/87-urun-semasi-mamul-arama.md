# Ürün şemasında mamul kodu araması

Tam mamul kodu, kısmi ad/kod eşleşmesine göre önceliklidir. Aranan mamul ve yalnız onun reçetesindeki alt bileşenler arama kapsamına alınır. Ortak Blank kullanan kardeş yarı mamuller ve diğer mamuller gösterilmez. Sonuçta tek Blank/yarı mamul varsa seçim otomatik görünür; arama temizlenince genel gezinme korunur.

Yarı mamul araması kendi Blank zincirini ve kendisinden üretilen mamulleri, Blank araması bağlı yarı mamul/mamulleri gösterir. Kod üretim algoritması değil kaynak reçete ilişkileri kullanılır.

Doğrulama: test-planning-tree-search.mjs, web derlemesi. Gerçek kaynakta 180747132180003 aramasında yalnız ilgili mamul bulunduğu kontrol edildi.
