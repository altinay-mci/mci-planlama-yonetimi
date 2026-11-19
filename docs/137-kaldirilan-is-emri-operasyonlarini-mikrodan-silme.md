# Kaldırılan operasyonların Mikro’dan silinmesi

Operasyon kaldırma işlemi `RtP_iptal=1` yazdığı için uygulama satırları gizliyor, Mikro ekranı ise eski plan satırlarını göstermeye devam ediyordu. Kaldırılan, işlem görmemiş operasyonlar artık aynı SQL işlemi içinde gerçekten silinir. Aktif veya iptal edilmiş üretim fişine bağlı operasyon kaldırılamaz. Öncesinde tam kaynak yedeği alınır; kaldırılan GUID’nin kalmadığı ve aktif operasyon sayısının düzenlenen planla eşleştiği doğrulanır. Hata durumunda miktar, operasyon ve malzeme planının tamamı geri alınır.

`MCI0000021 0001` iş emrindeki önceki düzenlemenin denetim kaydıyla M/Pc GUID’leri doğrulandı. Sıfır gerçekleşme ve fiş bağlantısı kontrollerinden sonra eski iki satır kaldırıldı. Tüketim satırının kaldırılmış 1. aşamaya bağlı kaldığı da doğrulandı ve mevcut HT aşamasına (3) bağlandı. Üretilen ürünün aşaması P (4) olarak korundu. İş emri, malzeme ve talep miktarları değiştirilmedi.

Son bağımsız Mikro okuması: **HT → P**, toplam **2 operasyon**, miktar **18 adet**. Yedek: `.local/mikro-sql/audit/8f6ff2b1-660e-4f08-8d8b-f6563d7e3e58-mci21-removed-operations-before.json`.

Kontroller: gerçek SQL işleminde operasyon GUID’sinin fiziksel olarak kaldırıldığını doğrulayan `test-work-order-plan-change.mjs --live`; stok çıkışlı iş emri regresyonu; hedef düzeltmenin önce geri alınan denemesi, ardından yetkilendirilmiş uygulaması. GitHub’a gönderim yapılmadı.
