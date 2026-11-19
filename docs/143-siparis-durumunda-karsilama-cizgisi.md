# Sipariş durumunda karşılama çizgisi

Onaylanan “Karşılama çizgisi” görünümü satış operasyon ekranına uygulandı. Müşteriye göre tekrarlanan tablo başlıkları ve büyük özet kutuları yerine her sipariş kendi kompakt satır kartında gösterilir.

Sipariş/termin, tam müşteri adı, ürün ve sipariş kodu; sipariş, sevk ve kalan miktarı birlikte gösterilir. Kalan miktarın mevcut kaynakları mamul, yarı mamul/kaplamasız, fason ve üretim paylarıyla çizgi üzerinde ayrılır. Karşılanmayan kısım “Eksik” olarak gösterilir. Yarı mamul payına katılan kaplamasız mamul ayrıca belirtilir. Çizgi yeni bir ihtiyaç hesabı veya rezervasyon oluşturmaz; mevcut hesaplanan payların kalan siparişle sınırlı görsel dağılımıdır. Yüksek aşamadan karşılanan pay alt aşamada ikinci defa çizilmez.

Fasonun gerçek çıkış tarihi ve gün sayısı, çıkış fişi yoksa sevk bekleme bilgisi, üretimdeki iş emirleri ve tüm operasyon yüzdeleri korunur. Bilinmeyen ilerleme sıfıra çevrilmez. İş emri bağlantıları mevcut operasyon/fiş ekranını açar.

“Alan filtreleri” bölümünde mevcut 12 Excel filtresi, sıralama, sayısal/tarih/gün/yüzde aralıkları ve operasyon seçimi korunur. “Sütunlar” bölümünde alan gizleme ve genişlik ayarları sürer; filtre bölümündeki tutamaçla veya klavyeyle genişlik değiştirilebilir. Aynı kullanıcıya özel görünüm endpoint'i ve sürüm denetimi kullanılır; eski kişisel tercihler sıfırlanmaz. Gizlenen kaynak payı çizgide nötr olarak yer alır, kalan kaynaklar yüzde 100'e büyütülmez.

Tüm siparişler tek sayfadadır. Başlangıçta başka Mikro okumasıyla çakışan operasyon ilerleme okuması sınırlı sayıda yeniden denenir. İş verileri ve Mikro kayıtları bu tasarım değişikliğiyle değiştirilmez.

Doğrulama:

- Web TypeScript ve Vite derlemesi.
- `test-sales-coverage.mjs`: miktar korunumu, fazla kaynakların çift sayılmaması, kaynak modelin değiştirilmemesi, gizli alanların davranışı.
- `test-sales-operations.mjs`, `test-sales-excel-filters.mjs`: mevcut dağıtım, tüm filtreler, fason gün/tarih ve operasyon yüzdeleri, sayfalama olmaması.
- `test-sales-view-preferences.mjs`: kullanıcı ayrımı, genişlik/gizleme kalıcılığı, sürüm çakışması; gerçek tercihler korunur.
- Tarayıcıda 273 canlı sipariş kontrol edildi. Tercih yazmaları taklit edilen ayrı tarayıcı testinde WOXER filtresi, fason gizleme, 500 px müşteri alanı, yenilemeden sonra ayarların korunması ve dar ekranda kartların taşmaması doğrulandı. Mikro/gerçek kullanıcı tercihlerine test yazması yapılmadı.

GitHub'a gönderilmedi.
