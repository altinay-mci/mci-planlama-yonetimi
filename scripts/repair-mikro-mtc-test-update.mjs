import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {mikroTestClient,sqlText} from './mikro-test-client.mjs';
const job=JSON.parse(await readFile('.local/mikro-api/transfers/813165e9-4abe-4bef-b60f-71f506f55042.json','utf8'));
const event=job.events.find(e=>e.status==='sending'),code='180747132080005';assert.equal(event.code,code);
const c=await mikroTestClient();assert.equal((await c.read('SELECT DB_NAME() AS db'))[0].db,'MikroDesktop_SBACNC_TEST');
const local=await fetch('http://127.0.0.1:3100/api/products?q='+code+'&limit=1').then(r=>r.json());assert.equal(local.items[0].nameTr,event.after[0].sto_isim);assert.equal(String(local.items[0].technical.L1),event.afterUser.Tam_Uzunluk_L1);
const snapshot=async()=>({stock:await c.read('SELECT * FROM STOKLAR WHERE sto_kod='+sqlText(code)),user:await c.read('SELECT u.* FROM STOKLAR_USER u JOIN STOKLAR s ON s.sto_Guid=u.Record_uid WHERE s.sto_kod='+sqlText(code)),sector:await c.read("SELECT * FROM STOK_SEKTORLERI WHERE sktr_kod=N'MTC'")});
const before=await snapshot();assert.equal(before.stock.length,1);assert.equal(before.stock[0].sto_Guid,event.before[0].sto_Guid);assert.equal(before.stock[0].sto_sektor_kodu,'MTC');
const folder='.local/mikro-api/repair-mtc-'+Date.now();await mkdir(folder,{recursive:true});await writeFile(folder+'/before.json',JSON.stringify(before,null,2));
const log={firm:'SBACNC_TEST',code,events:[],complete:false};
try{
 if(!before.sector.length){const row={sktr_kod:'MTC',sktr_ismi:'MTC'};await c.call('KayitKaydetV2',{Tablo:[{No:'8',KayitTipi:'0'}],Kayit:[row]});log.events.push({action:'missing-sector-created',row});}
 const old=(await snapshot()).stock[0];assert.equal(old.sto_Guid,before.stock[0].sto_Guid);
 await c.call('KayitKaydetV2',{Tablo:[{No:'13',KayitTipi:'1'}],Kayit:[{...event.after[0],sto_Guid:old.sto_Guid,user_tablo:[event.afterUser]}]});
 const after=await snapshot();await writeFile(folder+'/after.json',JSON.stringify(after,null,2));assert.equal(after.stock.length,1);assert.equal(after.stock[0].sto_isim,event.after[0].sto_isim);assert.equal(after.user[0].Tam_Uzunluk_L1,event.afterUser.Tam_Uzunluk_L1);
 const audit=new Set(['sto_lastup_date','sto_lastup_user','sto_degisti','sto_checksum','sto_Hash']);for(const [k,v]of Object.entries(before.stock[0]))if(!audit.has(k)&&!Object.hasOwn(event.after[0],k))assert.deepEqual(after.stock[0][k],v,'İlgisiz stok alanı değişti: '+k);
 for(const [k,v]of Object.entries(before.user[0]))if(!Object.hasOwn(event.afterUser,k))assert.deepEqual(after.user[0][k],v,'İlgisiz kullanıcı alanı değişti: '+k);
 assert.equal(after.sector.length,1);assert.equal(after.stock[0].sto_sektor_kodu,'MTC');log.complete=true;log.events.push({action:'stock-and-user-fields-verified',fields:[...Object.keys(event.after[0]),...Object.keys(event.afterUser)]});
}catch(e){log.error=e.message;process.exitCode=1;}finally{await writeFile(folder+'/result.json',JSON.stringify(log,null,2));console.log(JSON.stringify({folder,...log},null,2))}
