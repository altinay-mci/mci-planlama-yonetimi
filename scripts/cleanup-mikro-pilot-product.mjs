import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {mikroTestClient,sqlText} from './mikro-test-client.mjs';
const codes=['9752283039','9752283039-YM','9752283039-BL'],quoted=codes.map(sqlText).join(','),apply=process.argv.includes('--apply'),client=await mikroTestClient();
const folder='.local/mikro-api/delete-9752283039-'+Date.now();await mkdir(folder,{recursive:true});
const journal={firm:'SBACNC_TEST',codes,apply,events:[],complete:false};const persist=()=>writeFile(folder+'/journal.json',JSON.stringify(journal,null,2));
async function state(){return {stocks:await client.read('SELECT * FROM STOKLAR WHERE sto_kod IN ('+quoted+')'),userFields:await client.read('SELECT u.* FROM STOKLAR_USER u JOIN STOKLAR s ON s.sto_Guid=u.Record_uid WHERE s.sto_kod IN ('+quoted+')'),definitions:await client.read('SELECT * FROM URUNLER WHERE uru_stok_kod IN ('+quoted+')'),recipes:await client.read('SELECT * FROM URUN_RECETELERI WHERE rec_anakod IN ('+quoted+') OR rec_tuketim_kod IN ('+quoted+')'),routes:await client.read('SELECT * FROM URUN_ROTALARI WHERE URt_RotaUrunKodu IN ('+quoted+')'),barcodes:await client.read('SELECT * FROM BARKOD_TANIMLARI WHERE bar_stokkodu IN ('+quoted+')'),prices:await client.read('SELECT * FROM STOK_SATIS_FIYAT_LISTELERI WHERE sfiyat_stokkod IN ('+quoted+')')}}
async function send(method,body){journal.events.push({phase:'request',method,body,at:new Date().toISOString()});await persist();const result=await client.call(method,body);journal.events.push({phase:'response',method,result,at:new Date().toISOString()});await persist()}
try{
 assert.equal((await client.read('SELECT DB_NAME() AS name'))[0]?.name,'MikroDesktop_SBACNC_TEST');
 const before=await state();await writeFile(folder+'/before.json',JSON.stringify(before,null,2));
 assert.equal((await client.read('SELECT sth_Guid FROM STOK_HAREKETLERI WHERE sth_stok_kod IN ('+quoted+')')).length,0,'Üründe stok hareketi var; silme durduruldu.');
 assert.equal((await client.read('SELECT sip_Guid FROM SIPARISLER WHERE sip_stok_kod IN ('+quoted+')')).length,0,'Üründe sipariş var; silme durduruldu.');
 assert.ok(before.recipes.every(r=>codes.includes(r.rec_anakod)),'Başka ürün bu test ürününü tüketiyor; silme durduruldu.');
 const raw=await client.read("SELECT * FROM STOKLAR WHERE sto_kod=N'B-S705-Ø4,7'");await writeFile(folder+'/raw-preserved.json',JSON.stringify(raw,null,2));
 journal.beforeCounts=Object.fromEntries(Object.entries(before).map(([k,v])=>[k,v.length]));await persist();
 if(apply){
  for(const code of codes){for(const kind of new Set(before.routes.filter(r=>r.URt_RotaUrunKodu===code).map(r=>Number(r.URt_cinsi))))await send('UrunRotaSilV2',{evraklar:[{revizyon_aciklamasi:'MCi deneme ürünü temizliği',satirlar:[{URt_RotaUrunKodu:code,URt_cinsi:kind}]}]});}
  for(const code of codes){const kinds=new Map(before.recipes.filter(r=>r.rec_anakod===code).map(r=>[r.rec_anatipi+':'+r.rec_cinsi,{rec_anatipi:Number(r.rec_anatipi),rec_anakod:code,rec_cinsi:Number(r.rec_cinsi)}]));for(const row of kinds.values())await send('UrunReceteSilV2',{evraklar:[{revizyon_aciklamasi:'MCi deneme ürünü temizliği',satirlar:[row]}]});}
  for(const code of codes)if(before.definitions.some(r=>r.uru_stok_kod===code))await send('KayitKaydetV2',{Tablo:[{No:'63',KayitTipi:'2'}],Kayit:[{uru_stok_kod:code}]});
  for(const code of codes)if(before.stocks.some(r=>r.sto_kod===code))await send('KayitKaydetV2',{Tablo:[{No:'13',KayitTipi:'2'}],Kayit:[{sto_kod:code}]});
  const after=await state();await writeFile(folder+'/after.json',JSON.stringify(after,null,2));for(const [table,rows]of Object.entries(after))assert.equal(rows.length,0,table+': hedef ürün verisi kaldı.');
  if(before.stocks.length){const ids=before.stocks.map(s=>sqlText(s.sto_Guid)).join(',');const orphan=await client.read('SELECT * FROM STOKLAR_USER WHERE Record_uid IN ('+ids+')');journal.orphanUserRows=orphan.length;assert.equal(orphan.length,0,'Stok kartı silindi fakat kullanıcı alanı kaydı kaldı.');}
  assert.deepEqual(await client.read("SELECT * FROM STOKLAR WHERE sto_kod=N'B-S705-Ø4,7'"),raw,'Ortak ham madde kartı değişti.');journal.complete=true;
 }
 await persist();console.log(JSON.stringify({folder,...journal,events:journal.events.length},null,2));
}catch(e){journal.error=e.message;await persist();console.error(JSON.stringify({folder,error:e.message}));process.exitCode=1}
