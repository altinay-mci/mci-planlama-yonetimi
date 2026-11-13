# MCi Planlama Yönetimi

## GitHub ve sunucuya taşıma — 13 Kasım 2026

Bu repo uygulama kaynak kodunu, migration dosyalarını ve geliştirme belgelerini içerir. Mevcut SQL verileri, `.env`, `.local`, bağlantı parolaları, sertifikalar ve rapor çıktıları Git'e gönderilmez.

**Sunucuda kurulum ve geliştirme:** [Sunucuya taşıma rehberi](docs/113-github-ve-sunucuya-tasima.md). Güncel uygulama çalışmaları 100–112 numaralı belgelerde kayıtlıdır. Aşağıdaki tarihli notlar geçmiş aşamaları da içerir; canlıya alma talimatı olarak tek başına kullanılmamalıdır.

**Hazır taşıma paketi:** [Yedek doğrulama sonucu](docs/115-sunucu-tasima-hazirlik-sonucu.md) · [Sunucudaki Codex'e verilecek prompt](docs/114-sunucudaki-codex-promptu.md). Özel veri paketi repoda değildir; ayrıca güvenli şekilde taşınır.

GitHub'a gönderim canlı yayın anlamına gelmez. Mevcut sürümün Mikro yazma işlemleri SBACNC_TEST hedefiyle sınırlandırılmıştır. Canlı firma geçişi ayrı doğrulama gerektirir.

## Güncel durum — 10 Kasım 2026

SBACNC_TEST firmasından 12.957 mamul (12.842 standart, 115 eski özel), 3.870 Blank/yarı mamul, 71 ham madde ve 860 sarf aktarıldı. 181 kodları özel ürün olarak aynen korunur. PDM kontrol raporu güncel Mikro ürünlerinde aktiftir. Kaynak sorunları otomatik düzeltilmedi. [Güncel geçiş ve doğrulama raporu](docs/47-mikro-kaynagina-gecis-ve-kontrol.md).

Yeni ürün ekranında **Mikro’ya aktar**, ürün listesinde toplu aktarım düğmesi bulunur. Yeni kartlar stok, ürün tanıtım, reçete ve rotalarıyla yalnız SBACNC_TEST’e gönderilir; önce hedef kontrol edilir, sonuç geri okunur. Ayrı aktarım kontrol ekranları kullanıcı kararıyla kaldırıldı. [Kullanım, testler ve destek sınırları](docs/48-mikroya-yeni-urun-aktarimi.md).

Güncel genişletme: listenin solundaki seçim kutuları ve **Mikro’ya aktar / güncelle** düğmeleriyle kaynak ürünler de güncellenebilir. Planlama Türkçe ve İngilizce ürün adlarını elle düzenleyebilir. [Tekli/toplu güncelleme ve manuel adlar](docs/49-urun-secimi-guncelleme-ve-manuel-adlar.md).

**Son ekran kararı:** Mikro aktarımı artık yalnız reçete/rota penceresinde **Görsel akış** yanındaki **Mikro’ya aktar** sekmesindedir; liste/detay düğmeleri ve liste seçim kutuları kaldırıldı. Görsel akış mamul köklü açılır ürün ağacına dönüştü. Gerçek D1 aktif ölçülerden kaldırıldı; nominal çap korunur. [Güncel kullanım](docs/51-urun-agaci-aktarim-sekmesi-ve-d1-kaldirma.md).

Aşağıdaki eski tarihli pilot notları önceki aşamaların geçmişidir; güncel ürün sayıları için yukarıdaki rapor esas alınır.

Yerel pilot: NestJS + TypeScript API, React + TypeScript + Vite arayüzü, SQL Server Express, TypeORM migration ve pnpm workspace.

MF'de artık **Çap–hatve tablosu** ile yalnız istenen çiftler işaretlenebilir. Bağımsız çap × hatve yöntemi **Tüm kombinasyonlar** seçeneğinde korunur. Sabit örnek ürün şablonu yoktur. Kullanım ve doğrulama `docs/13-mf-cap-hatve-tablosu.md` belgesinde.

Son ek: MF'de tüm tanımlı hatveler çoklu seçilebilir; her çap × hatve ayrı ürün oluşturur. Örneğin M14 × 1,00 / 1,25 / 1,50 üç ayrı kod üretir. MF başlangıcında hatve otomatik seçilmez. Ayrıntılar `docs/12-mf-coklu-hatve.md` belgesinde.

Son ek: Özel ürünlerde müşteri adı zorunlu; listede, ayrıntıda ve Excel'de saklanır/gösterilir. Sol dişte en sona `-L` eklenir; içten soğutmayla örnek `ANA_KOD-ICAR-L`. 15 çekirdek ve 15 SQL test grubu geçti. Ayrıntılar `docs/11-ozel-musteri-ve-sol-dis.md` belgesinde.

Son ek: 49 üründe eski `2,5.000` çap gösterimi Excel ve uygulamada `2.500` yapıldı; bağlı sipariş kodları düzeltildi. Planlama için ürün ayrıntısına onaylı **Sil** işlemi eklendi. 14 SQL test grubu, dosya ve canlı çıktı kontrolleri geçti. Ayrıntılar `docs/10-cap-gosterimi-ve-urun-silme.md` belgesinde.

Son güncelleme: Kullanıcının isteğiyle **12.757 PDM ürünü aktarıldı**. Sol menüde **PDM kontrol raporu**: farklı article'da ortak kısa kod kullanan 2 grup/20 ürün; aynı article'da farklı kısa kod kullanan 10 aile/104 ürün. Kodlar korundu, otomatik kısa kod düzeltmesi yapılmadı. Kaynak alanları her ürünün ayrıntısında görülebilir. Kanıtlar `docs/09-pdm-aktarimi-ve-kontrol-raporu.md` belgesinde. Açık sayfayı yenileyin.

Başlangıç migration'ı ürün oluşturmaz; bu bilgisayarda ayrıca onaylı PDM aktarımı tamamlandı. Yeni ürünler mevcut kodlama algoritmalarıyla oluşturulur ve içeri aktarılan ürünlerle mükerrerlik kontrolü yapılır. Aynı PDM kaynağı ikinci kez çoğaltılmaz.

## Bu bilgisayardaki güncel durum — 8 Kasım 2026

- Node.js 26.13.0 ve Git 2.56.0 mevcut kurulumları kullanılıyor.
- pnpm 11.25.0 kullanıcı npm klasörüne kalıcı kuruldu. PATH için yeni terminal açın. Codex'in paket yürütücüsü ayrıca Node.js 24.22.1 kullanabiliyor; proje >=24.11 destekler.
- SSMS 22.11.3 kuruldu; kurucu yeniden başlatma bildirdi.
- SQL Server 2025 Express `MCIEXPRESS` kuruldu; servis çalışıyor. SQL yalnız 127.0.0.1/::1 üzerinde 14330 portunu dinliyor. Pilot/Test DB ve başlangıç migration'ı hazır.
- NVMe disk uyumsuzluğu Microsoft'un `ForcedPhysicalSectorSizeInBytes = * 4095` çözümü ve kullanıcının manuel yeniden başlatmasıyla giderildi. Onarılamayan yarım kurulum, yalnız sistem DB dosyaları doğrulanıp yedeklendikten sonra kaldırılarak aynı instance yeniden kuruldu. Eski Native Client korundu.
- Derleme, tip kontrolleri, 11 iş kuralı testi, 12 gerçek SQL kontrolü, 4 HTTP kontrol grubu ve 60 sütunlu Excel dışa aktarma testi geçti. Son üretim bağımlılığı denetiminde 0 bulgu var. Tarayıcı erişimi kayıtlı izin/politika tarafından engellendiği için görsel tarayıcı doğrulaması yapılmadı.

## Uygulamayı başlatma

Proje klasöründeki **`baslat.cmd`** dosyasını çift tıklayın. Açılan terminali kullanım boyunca açık tutun; durdurmak için Ctrl+C kullanın. Alternatif olarak normal PowerShell'de:

```powershell
Set-Location 'C:\Users\CETINBEY\Documents\ChatGPT\MCi Standart Ürün ve Özel Ürün Yönetimi'
pnpm dev
```

Sonra tarayıcıda aşağıdaki arayüz adresini açın. Veritabanı kurulumu ve migration bu bilgisayarda tamamlandı; yönetici betiğini tekrar çalıştırmak gerekmez. Uygulama ve migration hesapları farklıdır; parolalar Git dışında `.env` dosyasındadır. Uygulama hesabı sysadmin/DDL yetkili değildir.

- Arayüz: [http://127.0.0.1:5173/](http://127.0.0.1:5173/)
- API sağlık kontrolü: [http://127.0.0.1:3100/api/health](http://127.0.0.1:3100/api/health)
- `test:db` yalnız workspace kimliği doğrulanan, başlangıçta ürün içermeyen `MciProductTest` DB'de çalışır. Pilot verilerine dokunmaz; kendi test kayıtlarını sonunda temizler.

## Deneme akışı

1. Planlama çalışma alanında **Ürün oluştur** ekranını açın. M/MF/UNC/UNF/BSP/UNJF algoritması ve standart/özel türü seçin.
2. Katalog, kanal, kaplama, form, DIN, tolerans ve çapları seçip önizleyin. M için hatve kodu 00; MF için hatve seçimi vardır. Diğer diş tiplerinde hatve kodu çap eşlemesinden gelir.
3. Ürünleri kaydedin. Standart aileler aynı 4 haneli kısa kodu paylaşır; özel ürünün ana kodu 10 rakamdır. Soğutmada -ICA/-ICAR/-ICR eklenir.
4. Aynı kodlama özellikleriyle tekrar denerseniz işlem mevcut ürün uyarısıyla bekler. Ar-Ge ölçüsü farkı ayrı ürün açtırmaz; standart/özel birbirleriyle teknik karşılaştırılmaz.
5. Ar-Ge çalışma alanına geçip ürünün L1/L2/L3/P/DK/D2/SW ölçülerini doldurun. Eksikler görünür; ürün kullanılabilir.
6. Tek listede tür/durum/eksik bilgi filtrelerini deneyin; Excel çıktısı mevcut filtreye uyan bütün ürün alanlarını içerir, sayfalamayla sınırlanmaz.
7. Algoritmalar ekranında Planlama yeni sürüm/yeni algoritma taslağı oluşturup aktif edebilir. Eski ürünler kendi sürümünü korur. Kural değişikliği mevcut ürünleri yeniden kodlamaz.

## Pilotun sınırları

- Bu sürüm **yalnız 127.0.0.1** üzerinde çalışır. Üstteki Planlama/Ar-Ge seçimi yerel pilot yetki akışını denemek içindir, kullanıcı kimlik doğrulaması değildir. LAN/canlı yayın için bireysel hesap/SSO, HTTPS ve sunucu adımları ayrıca tamamlanacak. API başka ağ adresinde başlamayı reddeder.
- PDM aktarımı ve canlı kısa kod kontrol raporu tamamlandı; kullanıcı incelemesi/düzeltme işlemleri sıradaki aşama. `docs/06-eski-aile-kod-uyumsuzluklari.md` ilk tespit raporu; güncel uygulama kanıtları 09 numaralı belgede. Kaynak Excel ve eski kısa kodlar değiştirilmedi.
- Kullanıcının son kuralıyla sol diş son eki `-L` olarak tanımlandı. Varsa soğutma ekinden sonra gelir: `ANA_KOD-ICAR-L`. Kod gövdesinde ilave yön hanesi gerekmez.
- M35–M60 için iki haneli 35–60 üretim çap eşlemesi, M2,5 için tarihsel `02,5` ana kod bileşeni başlangıç tanımındadır; sipariş çapı ise kullanıcının belirttiği `2.500` biçimindedir. Yeni üretim için bu istisnalar denemede doğrulanmalı/değiştirilebilir algoritmadan düzenlenmelidir.
- Ad testleri PDM'deki seçili M, ovalama ve UNF örneklerinin dizilimini doğrular. Kaynaktaki bütün tarihsel adların doğruluğu garanti edilmez; bilinen İngilizce içerik hataları 05 numaralı belgede.
- Eski kodla arama yapılmaz; önceki değer yalnız değişiklik geçmişinde tutulur. Pasif kayıt yeniden aktif edilir. Kullanıcının sonraki isteğiyle Planlama'ya onay pencereli ürün silme eklendi; audit ve aile tahsisleri korunur. Kodun başka aileye devri otomatik yapılmaz.
- Dosya ekleri yoktur. Üretim kartları/reçeteler ve Mikro aktarım önizlemesi eklendi; gerçek ERP bağlantısı/gönderimi henüz yoktur. Migration otomatik şema eşitlemesi kullanmaz; `synchronize=false`.

## Geliştirme komutları

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
pnpm db:status
pnpm db:migrate
pnpm test:db
pnpm test:export
pnpm test:http
pnpm dev
```

Kodlama çekirdeği değişirse `pnpm --filter @mci/core build` ile derleyin. API TypeScript dosyaları ve sunucu `pnpm dev` içinde izlenir; frontend Vite ile yenilenir. Migration sürümleri `apps/api/src/migrations` altında. Şema geri alma ürün varken başlangıç migration'ında veri kaybını önlemek için durur; yedek/geri dönüş planı olmadan `db:revert` kullanılmamalı.

`pnpm test:http` için uygulama başka terminalde çalışıyor olmalı. Test yalnız okuma/önizleme yapar; pilot ürünlerine kayıt eklemez. Geliştirme sunucuları kullanıcının isteğiyle açık bırakılır. Kapalıysa `baslat.cmd` çalıştırın.

## Disk uyumluluğu ayarını inceleme / geri alma

Yönetici PowerShell'de `scripts/nvme-sector-fix.ps1` parametresiz salt okunur bilgi verir. `-Undo` önceki değeri `.local/nvme-sector-backup.json` dosyasından geri yükler; bu da manuel Windows yeniden başlatma gerektirir. Geri alma SQL'in çalışmasını tekrar engelleyebilir. Betik başka depolama ayarını değiştirmez.

Kaynak: [Microsoft — SQL Server disk sektörü uyumsuzluğu](https://learn.microsoft.com/en-us/troubleshoot/sql/database-engine/database-file-operations/troubleshoot-os-4kb-disk-sector-size).

## Üretim kartları ve reçeteler

**Ürünler** listesinde satırın sağındaki **Reçetelerini oluştur** düğmesiyle başlayın. Açılan pencere yalnız seçilen mamulün Blank/yarı mamul kartlarını ve tüketim reçetesini gösterir. Ham madde tanımlama, gram/adet girişi ve ürünün Mikro aktarım ön kontrolü aynı pencerededir. Aynı düğme ürün detayında da bulunur. Kodlama kuralları **Algoritmalar** sayfasındadır. Mikro’ya henüz gönderim yapılmaz. [Ayrıntılar](docs/14-uretim-kartlari-receteler-ve-mikro.md).

Reçete penceresindeki **Üretim rotası** bölümünde Blank/yarı mamul/mamul için operasyon ekleme, sıralama ve süre girişi yapılabilir. Ortak kart rotaları paylaşılır; Mikro süre eşlemesi henüz doğrulanmadığından aktarım taslaktır. [Rota kullanım ve sınırları](docs/15-urun-bazli-uretim-rotalari.md).

Rota operasyonları artık yerel test listelerinden seçilir: 11 operasyon, 53 iş merkezi ve 17 grup. İş merkezi/grup türünü seçip ilgili tanımı işaretleyin; grup üyeleri ekranda görünür. Listeler Mikro bağlantısına ihtiyaç duymaz. [Kullanım ve testler](docs/18-yerel-operasyon-is-merkezi-tanimlari.md).

Ham madde seçiminde HSS/PM filtresi yoktur. Mikro test kopyasından 67 kart yerel listeye alındı; Planlama her Blank için ham maddeleri ve gram/adet miktarlarını seçer. Mevcut kartlar/reçeteler korunur, kaynak tüketimler otomatik uygulanmaz. [Ayrıntılar](docs/19-yerel-ham-madde-aktarimi.md).


Ortak reçete/rota şablonları kaldırılmıştır. Rotalar kendi stok kartı veya mamul kaydında düzenlenir; farklı kartlara otomatik yayılmaz. Yeni yaklaşım henüz belirlenmedi. [Geri alma kaydı](docs/20-ortak-uretim-sablonlari.md).

Blank reçetesinde **Ham madde satırı ekle** ile birlikte tüketim ve alternatif grupları tanımlanır. 100 yazılması 100 gramdır; alternatif grubunda yalnız varsayılan toplam tüketime katılır. [Kullanım ve aktarım sınırları](docs/21-coklu-ham-madde-receteleri.md).


Güncel Mikro referansı **MikroDesktop_SBACNC** olarak değiştirildi. Salt okunur inceleme yapılır; yerel listeler henüz bu kaynaktan yenilenmedi. [Kaynak kararı](docs/22-guncel-mikro-referansi.md).


Güncel Mikro incelemesi ve reçete/rota için yeni plan hazırlandı; henüz uygulanmadı. [Bulgular](docs/23-guncel-recete-rota-incelemesi.md) · [Plan ve kabul ölçütleri](docs/24-recete-rota-yeniden-planlama.md).


## Yerel ağ ekip testi

Paylaşım adresi: **https://192.168.1.120:8443**. Ekip paketini **MCi-Ekip-Kurulum.zip** dosyasından, özel hesap bilgilerini **.local/lan/ekip-giris-bilgileri.txt** dosyasından alın. Her kişiye yalnız kendi hesabını iletin. Başlat/durdur için ag-paylasimini-baslat.cmd ve ag-paylasimini-durdur.cmd bulunur. [Kurulum, sınırlar ve doğrulama](docs/28-yerel-ag-ekip-erisimi.md).


Operasyon kartlarında **Sarf ekle** ile malzeme, miktar ve stok birimi seçilir. Üretim kapasitesi/ihtiyaç/kalan hesabı ve Sahadaki Sarf Malzemeler ekranı kullanıcı kararıyla kaldırılmıştır. [Güncel kapsam](docs/39-sarf-kapasitesi-ve-saha-ekraninin-kaldirilmasi.md). Ürün tanıtım kartı varsayılanları [yerel taslak](docs/30-urun-tanitim-karti-varsayilanlari.md) olarak gösterilir.
# Görsel üretim akışı

Ürünün **Reçete ve rota** penceresinde Hammadde → Blank → Yarı mamul → Mamul şeması bulunur. Operasyon kartına tıklayarak düzenleyin; hazırlık/işlem sürelerini, alternatif hammaddeleri ve sarfları birlikte görün. [Kullanım ve doğrulama](docs/31-gorsel-recete-rota-semasi.md). Açık ekip tarayıcılarında Ctrl+F5 ile yenileyin.


