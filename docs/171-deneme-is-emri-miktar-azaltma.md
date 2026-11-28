# Deneme iş emri 50 → 20 adet kontrolü

Bu testten sonra kullanıcının talebiyle deneme iş emri ve bağlı kayıtları silindi. Son durum [172 numaralı silme raporundadır](172-deneme-is-emri-silme-kontrolu.md); aşağıdaki değerler azaltma testi anına aittir.

28 Kasım 2026: Kullanıcının talebiyle yalnız `MC14976A8AC618835833A4C8` iş emri test veritabanı `MikroDesktop_SBACNC_TEST` üzerinde 50 adetten 20 adede düşürüldü. Bağlı talep `MCITST 1`. GitHub'a gönderilmedi.

| Kontrol | Önce | Sonra |
|---|---:|---:|
| Üretim `HL-BL-HSS-M10` | 50 adet | 20 adet |
| Hammadde `B-S705-Ø10,5` | 4,193301 kg | 1,6773204 kg |
| Talep ve planlanan talep miktarı | 50 | 20 |
| Talep–iş emri eşleşmesi | 50 | 20 |
| Malzeme durum / Mikro raporu satırı | 2 / 2 | 2 / 2 |

Uygulamanın `planChangePreview` ve `planChangeConfirm` akışı kullanıldı. Önce transaction geri alma denemesi yapıldı; tüm test kayıtları ve eski kayıt özetleri aynı kaldı. Ardından kalıcı değişiklik yapılıp bütün kontroller yeniden çalıştırıldı.

Malzeme planı ve malzeme durum kayıtları eşleşti. Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` rapor fonksiyonu 20 adet üretim ve 1,6773204 kg hammadde ihtiyacı döndürdü. Kontrol SQL rapor fonksiyonundan yapıldı; Mikro masaüstü rapor ekranı açılmadı. SQL float hammadde değeri `1.6773204000000002`; sayısal karşılaştırmalar 0,0000001 toleransıyla geçti.

Üç operasyonun plan miktarı 20, tamamlanan miktarları sıfır. İlk oluşturma denetimindeki sabit hazırlık süreleri korundu; adet başına süreler 20 ile hesaplandı. Operasyon kimlikleri, kodları ve merkezleri korundu. Malzeme durumlarında plan alanları ve güncelleme tarihi dışındaki bütün alanlar aynı kaldı. Deneme kaydı GUID'leri ve satır sayıları değişmedi; çift kayıt oluşmadı.

Yalnız denemeye ait kesin GUID'ler hariç tutularak 12 tablonun tüm kayıtları GUID sırasıyla sayıldı ve SHA-256 özetleri önce/sonra karşılaştırıldı. Tamamı eşit: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`.

Eski kayıtlara dokunulmadı. Stok veya üretim gerçekleşme fişi oluşturulmadı. Deneme iş emri planlanan (0) durumda ve 20 adet olarak bırakıldı.

Özel kanıtlar `.local/sql-record-audit/quantity-change-1795868329940/` altında: önizleme, test kayıtlarının önce/sonra görüntüleri, eski kayıt özetleri ve sonuç raporu. Araç `scripts/test-material-status-quantity-decrease.mjs --apply` yalnız bu test kimliğini ve 50 başlangıç miktarını kabul eder; sonuç 20 olduğundan tekrar yazmadan durur.
