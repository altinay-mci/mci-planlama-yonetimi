# Fason iş emri ayrımı

12 Kasım 2026 — kullanıcı düzeltmesi

Fason iş emri ayrımı Mikro bayrağına dayanmaz. Aynı açık iş emrinin üretim/malzeme planında pozitif yarı mamul tüketimi ve pozitif mamul çıktısı bulunmalıdır. Kaplamasız mamul çıktıları da kapsamdadır.

STOKLAR cinsi ve uygulamanın mevcut aşama ayrımı kullanılır: mamul cins 4; yarı mamul cins 3 ancak Blank kodu/adı taşımayan ürünler. Blank → yarı mamul ve hammadde → Blank iş emirleri fason sayılmaz. Eksik stok türü veya başka iş emrindeki tüketim/çıktıdan eşleşme uydurulmaz.

planning.service iş emri sorgusunda is_Fason_Fl kaldırıldı. Fason beklenen girişler tüketim/çıktı üzerinden etiketlenir. Hesapta ayrılan beklenen giriş fason iş emrinden geliyorsa satırda Fason iş emri var yazılır. Bu etiket fiziksel olarak fasona sevk edildiğini kanıtlamaz; Fasonda/Depo aksiyonu bekliyor ayrımı için sevk/dönüş hareketlerinin bağlanması halen gereklidir.

Kontroller: pnpm build, test-planning-outsourcing.mjs, test-planning-quantities.mjs. Kaplamalı/kaplamasız, Blank/yarı mamul/hammadde, farklı iş emri, sıfır tüketim ve eksik kart durumları kontrol edildi. Mikro'ya yazma yapılmadı; güncel veri API üzerinden salt okunur yenilendi.
