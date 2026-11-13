import assert from 'node:assert/strict';
import {mkdir,writeFile,open,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {mikroTestClient} from './mikro-test-client.mjs';
const c=await mikroTestClient(),folder='.local/mikro-api/source-'+Date.now();await mkdir(folder,{recursive:true});
const specs={stocks:['STOKLAR','sto_Guid'],userFields:['STOKLAR_USER','Record_uid'],definitions:['URUNLER','uru_Guid'],recipes:['URUN_RECETELERI','rec_Guid'],routes:['URUN_ROTALARI','URt_Guid'],routeDetails:['URUN_ROTA_DETAYLARI','urd_Guid'],operationDetails:['URETIM_OPERASYON_DETAYLARI','Opd_Guid'],operations:['URETIM_OPERASYONLARI','Op_Guid'],workCenters:['IS_MERKEZLERI','IsM_Guid'],groups:['ISMERKEZI_GRUPLARI','imgr_Guid'],operationRecipes:['OPERASYON_RECETELERI','opr_Guid'],mainGroups:['STOK_ANA_GRUPLARI','san_Guid']};
const manifest={database:(await c.read('SELECT DB_NAME() AS name'))[0].name,firm:c.settings.firmCode,readAt:new Date().toISOString(),access:'API SELECT only',tables:{},complete:false};assert.equal(manifest.database,'MikroDesktop_SBACNC_TEST');
await writeFile(folder+'/manifest.json',JSON.stringify(manifest,null,2));
for(const [key,[table,pk]]of Object.entries(specs)){
 const count=Number((await c.read('SELECT COUNT_BIG(*) AS n FROM dbo.['+table+']'))[0].n),file=await open(folder+'/'+key+'.json','w'),digest=createHash('sha256');let total=0;
 const append=async text=>{digest.update(text);await file.write(text)};
 try{await append('[');for(let offset=0;offset<count;offset+=1000){const rows=await c.read('SELECT * FROM dbo.['+table+'] ORDER BY ['+pk+'] OFFSET '+offset+' ROWS FETCH NEXT 1000 ROWS ONLY');assert.equal(rows.length,Math.min(1000,count-offset),table+' sayfalama tutarsız');for(const row of rows){await append((total?',':'')+JSON.stringify(row));total++;}if(total%10000===0)console.log(key+' '+total+'/'+count)}await append(']')}finally{await file.close()}
 assert.equal(Number((await c.read('SELECT COUNT_BIG(*) AS n FROM dbo.['+table+']'))[0].n),count,table+' okunurken kaynak sayısı değişti');
 manifest.tables[key]={table,pk,count:total,sha256:digest.digest('hex')};await writeFile(folder+'/manifest.json',JSON.stringify(manifest,null,2));console.log(key+': '+total);
}
manifest.complete=true;manifest.finishedAt=new Date().toISOString();await writeFile(folder+'/manifest.json',JSON.stringify(manifest,null,2));await writeFile('.local/mikro-api/current-source.json',JSON.stringify({folder,manifest},null,2));console.log(JSON.stringify({folder,complete:true,counts:Object.fromEntries(Object.entries(manifest.tables).map(([k,v])=>[k,v.count]))},null,2));
