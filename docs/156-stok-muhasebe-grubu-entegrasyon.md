# Stok kartı aktarımında muhasebe grubu ve entegrasyon

Kullanıcının eşlemesi: hammadde 001, blank 002, yarı mamul 002, mamul 003. Hazır alınan/ithal mamul de mamuldür ve 003 kullanır; kendiliğinden 004 ticari mallar grubuna geçirilmez. Bu, kullanıcı tanımlı Üretici Tipi alanından ve ürünün ana/alt gruplarından ayrı bir eşlemedir.

Mikro stok aktarımı önizlemesinde `STOK_MUHASEBE_GRUPLARI` tablosu okunur. Seçilen gruba ait `sto_muhgrup_kodu` ve 21 standart + 22 UFRS olmak üzere 43 hesap alanı stok satırına eklenir. Hesap değerleri örnek üründen kopyalanmaz ve sabit hesap numaraları kullanılmaz. Gruptaki boş hesaplar boş gönderilir. Eksik, pasif, yinelenen grup veya eksik şema alanı aktarımı engeller.

Mamulün normal kart/tam aktarımı ve bağımsız blank/yarı mamul stok kartı aktarımı aynı uygulamayı kullanır. Tam aktarımın mevcut hammadde/bileşen kartında yalnız kod ve muhasebe alanlarını içeren, mevcut kartı zorunlu kılan güncelleme hazırlanır; isim, birim ve ilgisiz alanlar gönderilmez. Kaynak türü, pasif/iptal durumu ve hammadde kg birimi korunur. Bağımsız kartın diğer stok bilgileri aynıysa yalnız muhasebe farkı güncellenebilir; farklı bir stok kartının türü/ismi otomatik değiştirilmez.

Önizleme grup eşlemesinin parmak izini saklar. Gönderim başlamadan ve her adım öncesinde gruplar tekrar okunur. Hesap/grup değişirse iş durur ve yeni önizleme gerekir. Mevcut hedef kayıt için önceki değişiklik kontrolü ve gönderim sonrası geri okuma doğrulaması devam eder. Kaynak Mikro API hedefi ve kullanıcı yetkileri değiştirilmedi.

Kontroller: `test-stock-accounting.mjs`, `test-mikro-transfer.mjs`, `test-standalone-card-transfer.mjs`, tedarik/üretici tipi, yetki ve web derlemeleri. Gerçek SBACNC_TEST grup tanımlarında salt okuma yapılarak 001/002/003 ve bütün alan eşlemeleri doğrulandı. Örnek 180747132080003 ürünü hiçbir değişiklik yapılmadan incelendi. Toplu stok güncellemesi yapılmadı; GitHub'a gönderilmedi.
