# Özel ürün boy kodlaması

Özel ürünlerde katalog serisi seçilmez. DIN normu sorulur; tanımlı DIN normlarından biri veya `DIN normu yok / Özel boy` seçilebilir. DIN seçilirse ürün adı normu içerir ve OAL eki kullanılmaz. Norm yoksa malzeme ve müşteriye ek olarak milimetre cinsinden özel boy girilir. Örneğin 100 için Türkçe adda DIN yerine `Boy 100 mm`, İngilizce adda `OAL 100 mm` kullanılır. Rastgele atanan 5 rakamlı ana kodun sonuna `-OAL100` eklenir. Soğutma ve sol diş ekleri varsa boydan önce gelir: `12345-ICAR-L-OAL100`.

Boy pozitif olmalı, en fazla 100000 mm ve üç ondalık hane içermelidir. Virgül ve nokta kabul edilir; `100,500` ile `100.5` aynı teknik ürünü tanımlar. Kodda nokta kullanılır. Toplam kod uzunluğu Mikro'nun 25 karakter sınırını aşarsa önizleme reddedilir.

Boy teknik benzersizliğe dahildir. Özel boy kullanılırken DIN özelliği dahil edilmez. DIN ve özel boy arasında seçim değiştirildiğinde diğerinin özellikleri temizlenir. Standart ürünlerin DIN/kod kuralları aynıdır. Mevcut kayıtlar otomatik değiştirilmez. Özel ürün ayrıntısındaki DIN veya özel boy düzenlendiğinde ad ve kod normal güncelleme akışından yeniden hesaplanır; elle değiştirilmiş ürün adları mevcut önceliğini korur.

Kontroller: özel boy adı/kodu, virgül normalizasyonu, farklı boyların farklı kimliği, eksik/geçersiz boyların reddi, kod uzunluğu sınırı, eski özel kayıt ve standart ürün uyumluluğu.
