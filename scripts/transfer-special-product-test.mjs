import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {mikroTestClient,sqlText} from './mikro-test-client.mjs';
import {productTransferModel} from './mikro-product-transfer-model.mjs';
const productId='5e07a089-1ae0-4cb5-93b3-c2dc81d89afe',apply=process.argv.includes('--apply');
const api=async(path,body)=>{const r=await fetch('http://127.0.0.1:3100/api'+path,{...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});assert.ok(r.ok,'Yerel API '+r.status);return r.json()};
async function load(){return {product:(await api('/products/'+productId)).product,chain:await api('/production/products/'+productId),routes:await Promise.all(['blank','semi','finished'].map(s=>api('/production/products/'+productId+'/routes/'+s))),plan:await api('/production/transfer-plan',{productIds:[productId]})}}
const fingerprint=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const local=await load(),pin=fingerprint(local),model=productTransferModel(local),client=await mikroTestClient();
const folder='.local/mikro-api/transfer-9752283039-'+Date.now();await mkdir(folder,{recursive:true});
const journal={firmCode:client.settings.firmCode,apply,startedAt:new Date().toISOString(),productCode:local.product.code,localFingerprint:pin,events:[],completed:false};
const persist=()=>writeFile(folder+'/journal.json',JSON.stringify(journal,null,2));
async function snapshot(){const quoted=[...model.codes,...model.rawCodes].map(sqlText).join(',');return {stocks:await client.read('SELECT * FROM dbo.STOKLAR WHERE sto_kod IN ('+quoted+')'),definitions:await client.read('SELECT * FROM dbo.URUNLER WHERE uru_stok_kod IN ('+quoted+')'),recipes:await client.read('SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod IN ('+quoted+')'),routes:await client.read('SELECT * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu IN ('+quoted+')')}}
function equalRow(row,expected){return Object.entries(expected).every(([k,v])=>{const actual=Object.entries(row).find(([key])=>key.toLowerCase()===k.toLowerCase())?.[1];return typeof v==='number'?Math.abs(Number(actual)-v)<1e-9:actual===v})}
async function send(method,payload,description){assert.equal(fingerprint(await load()),pin,'Yerel ürün/reçete/rota değişti; aktarım durduruldu.');journal.events.push({phase:'request',description,method,payload,at:new Date().toISOString()});await persist();const result=await client.call(method,payload);journal.events.push({phase:'response',description,result,at:new Date().toISOString()});await persist()}
try{
 const db=await client.read('SELECT DB_NAME() AS databaseName');assert.equal(db[0]?.databaseName,'MikroDesktop_SBACNC_TEST');
 const before=await snapshot();await writeFile(folder+'/before.json',JSON.stringify(before,null,2));await writeFile(folder+'/local.json',JSON.stringify(local,null,2));await writeFile(folder+'/model.json',JSON.stringify(model,null,2));
 for(const code of model.rawCodes){const raw=before.stocks.find(s=>s.sto_kod===code);assert.ok(raw,'Hedefte ham madde kartı bulunamadı: '+code);assert.ok(['KG','KİLOGRAM','KILOGRAM'].includes(raw.sto_birim1_ad),'Ham madde kg birimi doğrulanamadı');}
 for(const route of model.routes)for(const step of route.satirlar){assert.equal((await client.read('SELECT Op_Kodu FROM dbo.URETIM_OPERASYONLARI WHERE Op_Kodu='+sqlText(step.URt_OpKod)+' AND Op_iptal=0')).length,1,'Operasyon bulunamadı: '+step.URt_OpKod);const table=step.URt_ismerkezi_tipi===1?'ISMERKEZI_GRUPLARI':'IS_MERKEZLERI',key=step.URt_ismerkezi_tipi===1?'imgr_kod':'IsM_Kodu';assert.equal((await client.read('SELECT '+key+' FROM dbo.'+table+' WHERE '+key+'='+sqlText(step.URt_IsmerkeziveyaGrupKod))).length,1,'İş merkezi/grup bulunamadı: '+step.URt_IsmerkeziveyaGrupKod)}
 for(const stock of model.stocks){const old=before.stocks.find(s=>s.sto_kod===stock.sto_kod);if(old)assert.ok(equalRow(old,stock),'Mevcut stok farklı; otomatik üzerine yazılmadı: '+stock.sto_kod)}
 for(const def of model.definitions){const old=before.definitions.find(s=>s.uru_stok_kod===def.uru_stok_kod);if(old)assert.ok(equalRow(old,def),'Mevcut ürün kartı farklı; üzerine yazılmadı: '+def.uru_stok_kod)}
 for(const doc of model.recipes){const old=before.recipes.filter(s=>s.rec_anakod===doc.satirlar[0].rec_anakod);if(old.length)assert.ok(old.length===doc.satirlar.length&&doc.satirlar.every(s=>old.some(r=>equalRow(r,s))),'Mevcut reçete farklı; üzerine yazılmadı.')}
 for(const doc of model.routes){const old=before.routes.filter(s=>s.URt_RotaUrunKodu===doc.satirlar[0].URt_RotaUrunKodu);if(old.length)assert.ok(old.length===doc.satirlar.length&&doc.satirlar.every(s=>old.some(r=>equalRow(r,s))),'Mevcut rota farklı; üzerine yazılmadı.')}
 journal.preflight={database:db[0].databaseName,codes:model.codes,rawCodes:model.rawCodes,stocksToCreate:model.stocks.filter(s=>!before.stocks.some(r=>r.sto_kod===s.sto_kod)).length,definitions:model.definitions.length,recipeLines:model.recipes.flatMap(d=>d.satirlar).length,routeLines:model.routes.flatMap(d=>d.satirlar).length};await persist();
 if(apply){
  for(const stock of model.stocks)if(!before.stocks.some(s=>s.sto_kod===stock.sto_kod))await send('StokKaydetV2',{stoklar:[stock]},'Stok kartı '+stock.sto_kod);
  let current=await snapshot();
  for(const def of model.definitions){const old=current.definitions.find(s=>s.uru_stok_kod===def.uru_stok_kod);if(old&&!equalRow(old,def))throw Error('Stok açılışında oluşan ürün kartı farklı; ayrıca değerlendirilmelidir.');if(!old)await send('KayitKaydetV2',{Tablo:[{No:'63',KayitTipi:'0'}],Kayit:[def]},'Ürün tanıtım kartı '+def.uru_stok_kod)}
  for(const doc of model.recipes)if(!before.recipes.some(s=>s.rec_anakod===doc.satirlar[0].rec_anakod))await send('UrunReceteKaydetV2',{evraklar:[doc]},'Reçete '+doc.satirlar[0].rec_anakod);
  for(const doc of model.routes)if(!before.routes.some(s=>s.URt_RotaUrunKodu===doc.satirlar[0].URt_RotaUrunKodu))await send('UrunRotaKaydetV2',{evraklar:[doc]},'Rota '+doc.satirlar[0].URt_RotaUrunKodu);
  current=await snapshot();await writeFile(folder+'/after.json',JSON.stringify(current,null,2));
  for(const stock of model.stocks)assert.ok(current.stocks.some(s=>equalRow(s,stock)),'Stok alanları doğrulanamadı: '+stock.sto_kod);
  for(const def of model.definitions)assert.ok(current.definitions.some(s=>equalRow(s,def)),'Ürün kartı doğrulanamadı: '+def.uru_stok_kod);
  for(const doc of model.recipes)for(const row of doc.satirlar)assert.ok(current.recipes.some(s=>equalRow(s,row)),'Reçete alanları doğrulanamadı: '+row.rec_anakod);
  for(const doc of model.routes)for(const row of doc.satirlar)assert.ok(current.routes.some(s=>equalRow(s,row)),'Rota alanları doğrulanamadı: '+row.URt_RotaUrunKodu);
  for(const code of model.rawCodes)assert.equal(fingerprint(current.stocks.find(s=>s.sto_kod===code)),fingerprint(before.stocks.find(s=>s.sto_kod===code)),'Ham madde kartı değişti.');
  journal.completed=true;journal.verifiedAt=new Date().toISOString();
 }
 await persist();console.log(JSON.stringify({folder,apply,completed:journal.completed,preflight:journal.preflight},null,2));
}catch(e){journal.error=e.message;await persist();console.error(JSON.stringify({folder,error:e.message}));process.exitCode=1}

