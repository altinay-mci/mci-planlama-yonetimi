# Eski aile ve kısa kod uyumsuzlukları

Tarih: 7 Kasım 2026. Güncel durum (8 Kasım): 12.757 ürün aktarıldı; bu rapordaki çelişkili kısa kodlar aynen korundu. İki kontrol listesi uygulamadaki PDM kontrol raporunda, toplam 124 ayrı ürünle görünür. Kısa kod düzeltmesi yapılmadı; aktarım kanıtları 09 numaralı belgede. Aşağıdaki kaynak tespitleri geçerlidir.

Kaynak: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx`.
SHA-256: `39c9c8423e49bae0fc5bd6fb999aad4112e7d0d70a4c4819a136f57e05d73b6a`.

Yöntem: Başlıklar ve açıklamalar dışında 12.757 ürün adayı, B Kısa Article Kodu ve C Kısa İsmi değerleri üzerinden incelendi. Metinler korunarak yalnız baş/son boşluklar karşılaştırmada kırpıldı. Formül sonuçları dosyanın kayıtlı değerleridir; yeniden hesaplama yapılmadı. Kaynak Excel değiştirilmedi.

## Özet

- Bir ailede birden fazla kısa kod: **10 aile, 104 ürün satırı**.
- Farklı ailelerde aynı kısa kod: **2 kısa kod, 4 aile, 20 ürün satırı**.
- Aşağıdaki iki listenin toplamı 124 farklı ürün satırıdır. Sıfırla başlayan eski kodlar, kullanıcı kararı gereği tek başına hata sayılmaz.
- Hangi kodun doğru olduğu bu sayım veya kullanım sıklığıyla seçilmedi. En sık kullanılan kod otomatik doğru kabul edilmeyecek.

## 1. Aynı ailede farklı kısa kodlar

| Kısa Article Kodu | Kısa kodlar ve satır sayıları | Toplam |
| --- | --- | ---: |
| 64703108 | `2155` (7); `9568` (1) | 8 |
| 64713108 | `2192` (7); `9569` (1) | 8 |
| 65735208 | `5531` (8); `5562` (1) | 9 |
| 65835308 | `7381` (27); `7382` (1) | 28 |
| 66732108 | `1841` (1); `9262` (7) | 8 |
| 67703116 | `1765` (7); `4346` (1) | 8 |
| 68703116 | `0` (1); `4997` (7) | 8 |
| 68753115 | `7688` (1); `9261` (7) | 8 |
| 68753116 | `7990` (1); `8428` (7) | 8 |
| 76702118 | `3931` (4); `8460` (7) | 11 |

## 2. Farklı ailelerde aynı kısa kod

| Ortak kısa kod | Kısa Article Kodları ve satır sayıları | Toplam |
| --- | --- | ---: |
| 6060 | `66332225` (7); `66332325` (3) | 10 |
| 6061 | `64333225` (7); `64333325` (3) | 10 |

## 3. Satır bazında kanıtlar

Kaynak adresleri, kodları değiştirmeden incelenecek satırları gösterir. `0` değeri boş veya eksik sayıya otomatik çevrilmedi; aile 68703116 içindeki ayrı kısa kod değeri olarak raporlandı.

### Aile: 64703108

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A5925:E5925 | 180647031080012 | 64703108 | 2155 | 12.000 | 2155 12.000 |
| M MF Mak. Klv!A5926:E5926 | 180647031080014 | 64703108 | 2155 | 14.000 | 2155 14.000 |
| M MF Mak. Klv!A5927:E5927 | 180647031080016 | 64703108 | 2155 | 16.000 | 2155 16.000 |
| M MF Mak. Klv!A5928:E5928 | 180647031080018 | 64703108 | 2155 | 18.000 | 2155 18.000 |
| M MF Mak. Klv!A5929:E5929 | 180647031080020 | 64703108 | 2155 | 20.000 | 2155 20.000 |
| M MF Mak. Klv!A5930:E5930 | 180647031080022 | 64703108 | 2155 | 22.000 | 2155 22.000 |
| M MF Mak. Klv!A5931:E5931 | 180647031080024 | 64703108 | 2155 | 24.000 | 2155 24.000 |
| M MF Mak. Klv!A10636:E10636 | 180647031080008 | 64703108 | 9568 | 8.000 | 9568 8.000 |

### Aile: 64713108

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A6133:E6133 | 180647131080012 | 64713108 | 2192 | 12.000 | 2192 12.000 |
| M MF Mak. Klv!A6134:E6134 | 180647131080014 | 64713108 | 2192 | 14.000 | 2192 14.000 |
| M MF Mak. Klv!A6135:E6135 | 180647131080016 | 64713108 | 2192 | 16.000 | 2192 16.000 |
| M MF Mak. Klv!A6136:E6136 | 180647131080018 | 64713108 | 2192 | 18.000 | 2192 18.000 |
| M MF Mak. Klv!A6137:E6137 | 180647131080020 | 64713108 | 2192 | 20.000 | 2192 20.000 |
| M MF Mak. Klv!A6138:E6138 | 180647131080022 | 64713108 | 2192 | 22.000 | 2192 22.000 |
| M MF Mak. Klv!A6139:E6139 | 180647131080024 | 64713108 | 2192 | 24.000 | 2192 24.000 |
| M MF Mak. Klv!A10637:E10637 | 180647131080008 | 64713108 | 9569 | 8.000 | 9569 8.000 |

### Aile: 65735208

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A2066:E2066 | 180657352080003 | 65735208 | 5531 | 3.000 | 5531 3.000 |
| M MF Mak. Klv!A2067:E2067 | 180657352080004 | 65735208 | 5531 | 4.000 | 5531 4.000 |
| M MF Mak. Klv!A2068:E2068 | 180657352080005 | 65735208 | 5531 | 5.000 | 5531 5.000 |
| M MF Mak. Klv!A2069:E2069 | 180657352080006 | 65735208 | 5531 | 6.000 | 5531 6.000 |
| M MF Mak. Klv!A2070:E2070 | 180657352080008 | 65735208 | 5531 | 8.000 | 5531 8.000 |
| M MF Mak. Klv!A2071:E2071 | 180657352080010 | 65735208 | 5531 | 10.000 | 5531 10.000 |
| M MF Mak. Klv!A5753:E5753 | 180657352080002 | 65735208 | 5531 | 2.000 | 5531 2.000 |
| M MF Mak. Klv!A5785:E5785 | 180657352080002,5 | 65735208 | 5531 | 2,5.000 | 5531 2,5.000 |
| M MF Mak. Klv!A10634:E10634 | 180657352080006-ICA | 65735208 | 5562 | 6.000 | 5562 6.000 |

### Aile: 65835308

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A3344:E3344 | 180658353080104 | 65835308 | 7381 | 4.003 | 7381 4.003 |
| M MF Mak. Klv!A3345:E3345 | 180658353080105 | 65835308 | 7381 | 5.003 | 7381 5.003 |
| M MF Mak. Klv!A3346:E3346 | 180658353080106 | 65835308 | 7381 | 6.003 | 7381 6.003 |
| M MF Mak. Klv!A3347:E3347 | 180658353080206 | 65835308 | 7381 | 6.004 | 7381 6.004 |
| M MF Mak. Klv!A3348:E3348 | 180658353080208 | 65835308 | 7381 | 8.004 | 7381 8.004 |
| M MF Mak. Klv!A3349:E3349 | 180658353080210 | 65835308 | 7381 | 10.004 | 7381 10.004 |
| M MF Mak. Klv!A3350:E3350 | 180658353080308 | 65835308 | 7381 | 8.005 | 7381 8.005 |
| M MF Mak. Klv!A3351:E3351 | 180658353080310 | 65835308 | 7381 | 10.005 | 7381 10.005 |
| M MF Mak. Klv!A3352:E3352 | 180658353080312 | 65835308 | 7381 | 12.005 | 7381 12.005 |
| M MF Mak. Klv!A3353:E3353 | 180658353080314 | 65835308 | 7381 | 14.005 | 7381 14.005 |
| M MF Mak. Klv!A3354:E3354 | 180658353080316 | 65835308 | 7381 | 16.005 | 7381 16.005 |
| M MF Mak. Klv!A3355:E3355 | 180658353080318 | 65835308 | 7381 | 18.005 | 7381 18.005 |
| M MF Mak. Klv!A3356:E3356 | 180658353080320 | 65835308 | 7381 | 20.005 | 7381 20.005 |
| M MF Mak. Klv!A3357:E3357 | 180658353080324 | 65835308 | 7381 | 24.005 | 7381 24.005 |
| M MF Mak. Klv!A3358:E3358 | 180658353080410 | 65835308 | 7381 | 10.006 | 7381 10.006 |
| M MF Mak. Klv!A3359:E3359 | 180658353080412 | 65835308 | 7381 | 12.006 | 7381 12.006 |
| M MF Mak. Klv!A3360:E3360 | 180658353080414 | 65835308 | 7381 | 14.006 | 7381 14.006 |
| M MF Mak. Klv!A3361:E3361 | 180658353080512 | 65835308 | 7381 | 12.007 | 7381 12.007 |
| M MF Mak. Klv!A3362:E3362 | 180658353080514 | 65835308 | 7381 | 14.007 | 7381 14.007 |
| M MF Mak. Klv!A3363:E3363 | 180658353080516 | 65835308 | 7381 | 16.007 | 7381 16.007 |
| M MF Mak. Klv!A3364:E3364 | 180658353080518 | 65835308 | 7381 | 18.007 | 7381 18.007 |
| M MF Mak. Klv!A3365:E3365 | 180658353080520 | 65835308 | 7381 | 20.007 | 7381 20.007 |
| M MF Mak. Klv!A3366:E3366 | 180658353080522 | 65835308 | 7381 | 22.007 | 7381 22.007 |
| M MF Mak. Klv!A3367:E3367 | 180658353080524 | 65835308 | 7381 | 24.007 | 7381 24.007 |
| M MF Mak. Klv!A3368:E3368 | 180658353080718 | 65835308 | 7381 | 18.008 | 7381 18.008 |
| M MF Mak. Klv!A3369:E3369 | 180658353080722 | 65835308 | 7381 | 22.008 | 7381 22.008 |
| M MF Mak. Klv!A3370:E3370 | 180658353080724 | 65835308 | 7381 | 24.008 | 7381 24.008 |
| M MF Mak. Klv!A10635:E10635 | 180658353080308-ICA | 65835308 | 7382 | 8.005 | 7382 8.005 |

### Aile: 66732108

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A328:E328 | 180667321080012 | 66732108 | 9262 | 12.000 | 9262 12.000 |
| M MF Mak. Klv!A329:E329 | 180667321080014 | 66732108 | 9262 | 14.000 | 9262 14.000 |
| M MF Mak. Klv!A330:E330 | 180667321080016 | 66732108 | 9262 | 16.000 | 9262 16.000 |
| M MF Mak. Klv!A331:E331 | 180667321080018 | 66732108 | 9262 | 18.000 | 9262 18.000 |
| M MF Mak. Klv!A332:E332 | 180667321080020 | 66732108 | 9262 | 20.000 | 9262 20.000 |
| M MF Mak. Klv!A333:E333 | 180667321080022 | 66732108 | 9262 | 22.000 | 9262 22.000 |
| M MF Mak. Klv!A334:E334 | 180667321080024 | 66732108 | 9262 | 24.000 | 9262 24.000 |
| M MF Mak. Klv!A10549:E10549 | 180667321080010 | 66732108 | 1841 | 10.000 | 1841 10.000 |

### Aile: 67703116

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| Ovalama Kılavuz!A194:E194 | 180677031160012 | 67703116 | 1765 | 12.000 | 1765 12.000 |
| Ovalama Kılavuz!A195:E195 | 180677031160014 | 67703116 | 1765 | 14.000 | 1765 14.000 |
| Ovalama Kılavuz!A196:E196 | 180677031160016 | 67703116 | 1765 | 16.000 | 1765 16.000 |
| Ovalama Kılavuz!A439:E439 | 180677031160018 | 67703116 | 1765 | 18.000 | 1765 18.000 |
| Ovalama Kılavuz!A440:E440 | 180677031160020 | 67703116 | 1765 | 20.000 | 1765 20.000 |
| Ovalama Kılavuz!A441:E441 | 180677031160022 | 67703116 | 1765 | 22.000 | 1765 22.000 |
| Ovalama Kılavuz!A442:E442 | 180677031160024 | 67703116 | 1765 | 24.000 | 1765 24.000 |
| Ovalama Kılavuz!A931:E931 | 180677031160008 | 67703116 | 4346 | 8.000 | 4346 8.000 |

### Aile: 68703116

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| Ovalama Kılavuz!A2:E2 | 180687031160008 | 68703116 | 0 | 8.000 | 0 8.000 |
| Ovalama Kılavuz!A11:E11 | 180687031160012 | 68703116 | 4997 | 12.000 | 4997 12.000 |
| Ovalama Kılavuz!A1103:E1103 | 180687031160014 | 68703116 | 4997 | 14.000 | 4997 14.000 |
| Ovalama Kılavuz!A1104:E1104 | 180687031160016 | 68703116 | 4997 | 16.000 | 4997 16.000 |
| Ovalama Kılavuz!A1105:E1105 | 180687031160018 | 68703116 | 4997 | 18.000 | 4997 18.000 |
| Ovalama Kılavuz!A1106:E1106 | 180687031160020 | 68703116 | 4997 | 20.000 | 4997 20.000 |
| Ovalama Kılavuz!A1107:E1107 | 180687031160022 | 68703116 | 4997 | 22.000 | 4997 22.000 |
| Ovalama Kılavuz!A1108:E1108 | 180687031160024 | 68703116 | 4997 | 24.000 | 4997 24.000 |

### Aile: 68753115

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| Ovalama Kılavuz!A526:E526 | 180687531150008 | 68753115 | 7688 | 8.000 | 7688 8.000 |
| Ovalama Kılavuz!A527:E527 | 180687531150012 | 68753115 | 9261 | 12.000 | 9261 12.000 |
| Ovalama Kılavuz!A528:E528 | 180687531150014 | 68753115 | 9261 | 14.000 | 9261 14.000 |
| Ovalama Kılavuz!A529:E529 | 180687531150016 | 68753115 | 9261 | 16.000 | 9261 16.000 |
| Ovalama Kılavuz!A530:E530 | 180687531150018 | 68753115 | 9261 | 18.000 | 9261 18.000 |
| Ovalama Kılavuz!A531:E531 | 180687531150020 | 68753115 | 9261 | 20.000 | 9261 20.000 |
| Ovalama Kılavuz!A532:E532 | 180687531150022 | 68753115 | 9261 | 22.000 | 9261 22.000 |
| Ovalama Kılavuz!A533:E533 | 180687531150024 | 68753115 | 9261 | 24.000 | 9261 24.000 |

### Aile: 68753116

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| Ovalama Kılavuz!A534:E534 | 180687531160008 | 68753116 | 7990 | 8.000 | 7990 8.000 |
| Ovalama Kılavuz!A535:E535 | 180687531160012 | 68753116 | 8428 | 12.000 | 8428 12.000 |
| Ovalama Kılavuz!A536:E536 | 180687531160014 | 68753116 | 8428 | 14.000 | 8428 14.000 |
| Ovalama Kılavuz!A537:E537 | 180687531160016 | 68753116 | 8428 | 16.000 | 8428 16.000 |
| Ovalama Kılavuz!A538:E538 | 180687531160018 | 68753116 | 8428 | 18.000 | 8428 18.000 |
| Ovalama Kılavuz!A539:E539 | 180687531160020 | 68753116 | 8428 | 20.000 | 8428 20.000 |
| Ovalama Kılavuz!A540:E540 | 180687531160022 | 68753116 | 8428 | 22.000 | 8428 22.000 |
| Ovalama Kılavuz!A541:E541 | 180687531160024 | 68753116 | 8428 | 24.000 | 8428 24.000 |

### Aile: 76702118

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| M MF Mak. Klv!A453:E453 | 180767021180012 | 76702118 | 8460 | 12.000 | 8460 12.000 |
| M MF Mak. Klv!A454:E454 | 180767021180014 | 76702118 | 8460 | 14.000 | 8460 14.000 |
| M MF Mak. Klv!A455:E455 | 180767021180016 | 76702118 | 8460 | 16.000 | 8460 16.000 |
| M MF Mak. Klv!A456:E456 | 180767021180018 | 76702118 | 8460 | 18.000 | 8460 18.000 |
| M MF Mak. Klv!A457:E457 | 180767021180020 | 76702118 | 8460 | 20.000 | 8460 20.000 |
| M MF Mak. Klv!A458:E458 | 180767021180022 | 76702118 | 8460 | 22.000 | 8460 22.000 |
| M MF Mak. Klv!A459:E459 | 180767021180024 | 76702118 | 8460 | 24.000 | 8460 24.000 |
| M MF Mak. Klv!A10550:E10550 | 180767021180004 | 76702118 | 3931 | 4.000 | 3931 4.000 |
| M MF Mak. Klv!A10551:E10551 | 180767021180005 | 76702118 | 3931 | 5.000 | 3931 5.000 |
| M MF Mak. Klv!A10552:E10552 | 180767021180006 | 76702118 | 3931 | 6.000 | 3931 6.000 |
| M MF Mak. Klv!A10553:E10553 | 180767021180008 | 76702118 | 3931 | 8.000 | 3931 8.000 |

### Paylaşılan kısa kod: 6060

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| UNJF!A2:E2 | 180663322254001 | 66332225 | 6060 | 3.505 | 6060 3.505 |
| UNJF!A3:E3 | 180663322254102 | 66332225 | 6060 | 4.166 | 6060 4.166 |
| UNJF!A4:E4 | 180663322254203 | 66332225 | 6060 | 4.826 | 6060 4.826 |
| UNJF!A5:E5 | 180663322254304 | 66332225 | 6060 | 5.486 | 6060 5.486 |
| UNJF!A6:E6 | 180663322254405 | 66332225 | 6060 | 6.350 | 6060 6.350 |
| UNJF!A7:E7 | 180663322254506 | 66332225 | 6060 | 7.938 | 6060 7.938 |
| UNJF!A8:E8 | 180663322254607 | 66332225 | 6060 | 9.525 | 6060 9.525 |
| UNJF!A9:E9 | 180663323254708 | 66332325 | 6060 | 11.113 | 6060 11.113 |
| UNJF!A10:E10 | 180663323254809 | 66332325 | 6060 | 12.700 | 6060 12.700 |
| UNJF!A11:E11 | 180663323254910 | 66332325 | 6060 | 15.875 | 6060 15.875 |

### Paylaşılan kısa kod: 6061

| Kaynak sayfa / satır | Üretim kodu A | Article B | Kısa kod C | Çap kodu D | Sipariş kodu E |
| --- | --- | --- | --- | --- | --- |
| UNJF!A12:E12 | 180643332254001 | 64333225 | 6061 | 3.505 | 6061 3.505 |
| UNJF!A13:E13 | 180643332254102 | 64333225 | 6061 | 4.166 | 6061 4.166 |
| UNJF!A14:E14 | 180643332254203 | 64333225 | 6061 | 4.826 | 6061 4.826 |
| UNJF!A15:E15 | 180643332254304 | 64333225 | 6061 | 5.486 | 6061 5.486 |
| UNJF!A16:E16 | 180643332254405 | 64333225 | 6061 | 6.350 | 6061 6.350 |
| UNJF!A17:E17 | 180643332254506 | 64333225 | 6061 | 7.938 | 6061 7.938 |
| UNJF!A18:E18 | 180643332254607 | 64333225 | 6061 | 9.525 | 6061 9.525 |
| UNJF!A19:E19 | 180643333254708 | 64333325 | 6061 | 11.113 | 6061 11.113 |
| UNJF!A20:E20 | 180643333254809 | 64333325 | 6061 | 12.700 | 6061 12.700 |
| UNJF!A21:E21 | 180643333254910 | 64333325 | 6061 | 15.875 | 6061 15.875 |

## Kullanıcının belirlediği çözüm yöntemi

- Rapordaki çelişkili hiçbir kısa kod içeri aktarma öncesinde/sırasında değiştirilmez; kaynak article, kısa kod ve sipariş kodu korunur.
- Yazılım içindeki hata raporu bu satırları ve aile/kod çatışmalarını gösterir. Kullanıcı kontrol ederek kayıtları tek tek düzeltir; doğru kod şimdi seçilmeyecek.
- Düzeltmenin sipariş koduna etkisi gösterilir; otomatik toplu yeniden kodlama veya çoğunluk kodunu doğru seçme yok. Değişiklik sonrası raporun çözüm durumu yenilenir.
- Yeni aile/kısa kod atamaları normal benzersizlik kurallarına tabidir; tarihsel çelişki yeni çelişki oluşturma izni değildir.
- Aktif/Pasif ve yetki kurallarıyla kontrollü düzeltme yapılır. Güncellenen eski kod arama aliası olmaz; audit kaydı arama eşleşmesi sayılmaz.
