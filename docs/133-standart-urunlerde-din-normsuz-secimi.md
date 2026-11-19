# Standart ürünlerde DIN normsuz seçimi

Standart ürün oluşturma ve ürün ayrıntısındaki DIN alanında `DIN normsuz` seçeneği bulunur. Seçilirse Türkçe ve İngilizce adlarda DIN normu yazılmaz. Özel boy istenmez ve OAL eki oluşturulmaz. Mevcut DIN seçimleri ve kayıtlar değişmez.

Normsuz seçimin DIN kod bölümü 0'dır. Bu değer teknik kimliğe ve article ailesine dahildir; normlu ürünle aynı teknik kayıt olarak değerlendirilmez. Yeni isimde boş kalan DIN bölümünün ayıracı temizlenir; G1/8 gibi gerçek ölçü gösterimleri korunur.

Üretim kartı türetildiğinde yarı mamul kodu aynı DIN 0 bölümünü korur. Normsuz Blank kodu `-ND` ile ayrılır; örneğin `ST-BL-PM-M12-ND`. Böylece geçmişte DIN'i kod sonuna yazılmadan açılmış normlu Blank kartlarıyla kod çakışması veya yanlış stok birleştirmesi yapılmaz. Sadece açık normsuz seçimi boş DIN ile türetilebilir; eksik/geçersiz normlar normsuz sayılmaz.

Kontroller: altı diş sisteminde ad/kod/kimlik, toplu seçim, Blank ve yarı mamul türetme, G1/8 gösterimi, standart ve özel ürün regresyonları; web/API derlemesi; çalışan API'de kayıt oluşturmadan önizleme. GitHub'a gönderilmez.
