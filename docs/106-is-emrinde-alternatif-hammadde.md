# İş emrinde alternatif hammadde seçimi

13.11.2026

Alternatif içeren her reçete satırında Planlama ana veya alternatif stok kartını açıkça seçer. Miktar istemciden alınmaz. Ana tüketim `rec_tuketim_miktar / rec_anamiktar`, alternatifin kendi tüketimi `rec_alt_N_katsayi` üzerinden hesaplanır. Alternatif katsayı ayrıca ana miktara bölünmez. Kilogram birimli kartlarda form gram/adet ve toplam gram ile kilogramı gösterir.

Seçim reçete GUID'si ve seçenek numarasıyla kaydedilir. Reçete sürümü, seçenek üyeliği, stok kartı, pozitif tüketim ve birim doğrulanır. Yalnız birinci stok birimi ve ana hammaddeyle aynı stok birimindeki alternatifler desteklenir. Bir reçete satırının alternatifi birlikte tüketilecek ilave malzeme değildir; farklı reçete satırları birlikte korunur.

Talep fişi, planlanan iş emri ve aktivasyon akışı seçimi taşır. Yarıda kalmış MCI 8 talebi yeni talep oluşturmadan seçim yapılarak sürdürülebilir. Planlanan iş emri oluştuktan sonra bu formdan malzeme seçimi değiştirilemez. Ürün reçetesi değiştirilmez; iş emri malzeme planındaki kod ve tüketim seçime göre kaydedilir. SQL onayında güncel kaynak yeniden okunur ve fingerprint doğrulanır. Başka reçete, rota ve stok kontrolleri korunur.

Çevrimdışında önceden saklanmış seçenekler varsa seçim taslağa alınır; aktarımda güncel reçete yeniden doğrulanır. Güncel veriyle uyuşmayan seçim gönderilmez.

## Doğrulama

- API ve web derlemeleri geçti.
- `test-request-material-selection.mjs`: ana/alternatif seçimi, alternatifin kendi katsayısı, 420 adet tüketim, kaynak reçetenin korunması, geçersiz/tekrarlı seçim ve birim kontrolleri.
- `test-production-workflow.mjs`: seçimin akışta saklanması, başarısız iş emri adımından seçimle devam, talep fişinin tekrarlanmaması.
- `test-order-workbench.mjs`: React sunucu renderinde 52,73009 gram/adet ve 420 adet için 22.146,6378 gram gösterimi.
- Mevcut üretim stok engeli testleri geçti.
- Gerçek SBACNC_TEST reçetesi salt okunur kontrol edildi: ST-BL-HSS-M08 ana B-S705-Ø8,7 (0,05153849 kg/adet), alternatif B-S705-Ø8,8 (0,05273009 kg/adet).
- MCI 8 için iki seçeneğin önizlemesi hammadde kontrolünü geçti, mevcut operasyon-detayı süre/iş merkezi kontrolünde durdu. SQL iş emri kaydı/aktivasyon yapılmadı; gerçek uçtan uca kayıt henüz doğrulanmadı. Bu ayrı rota kuralı otomatik olarak değiştirilmedi.
