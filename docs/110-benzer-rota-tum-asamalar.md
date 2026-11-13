# Benzer rota aramasında tüm üretim aşamaları

13.11.2026

Eski arama yalnız `ProductionCard.stage='semi'` kartlarını iç birleştirmeyle sorguluyordu. Artık aktif Blank/yarı mamul kartları ve aktif mamul ürünleri kendi kayıtlı `ProductionRoute` bağlantıları üzerinden listelenir. İçi boş rotalar listelenmez. Tür filtresi: tümü, Blank, yarı mamul, mamul. Editör hangi aşamadaysa arama o türle açılır.

Üretim kodu, ürün adı ve sipariş/kısa kod araması bütün aşamaları kapsar; kısmi arama ve sayfalama korunur. Kartta kaynak aşama etiketi görünür. Filtre/arama değiştiğinde eski sonuç ve seçim temizlenir. Kopyalama mevcut taslak mekanizmasını kullanır; kaynak rota değiştirilmez ve kullanıcı kaydetmeden hedef rota kalıcılaştırılmaz.

API/web derlemeleri ve `test-route-library.mjs` geçti. Yerel veride 159 Blank, 3646 yarı mamul, 12553 mamul, toplam 16358 kayıtlı operasyon içeren rota doğrulandı. Üç aşamada tam/kısmi kod araması ve geçersiz tür reddi kontrol edildi. Mikro'ya veri yazılmadı.
