import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {ProductionCard} from '../apps/api/dist/production.entities.js';
import {ProductEntity,ChangeEntity} from '../apps/api/dist/entities.js';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function buildRawPlan(source){
 assert.equal(source.database,'MikroDesktop_SBACNC_TEST','Yalnız güncel Mikro test kaynağı kullanılabilir; eski kaynak aktarımı kapalı.');assert.ok(Array.isArray(source.rows)&&source.rows.length>0);
 const rows=source.rows.map(row=>{assert.equal(row.stockType,11);assert.ok(['KG','KİLOGRAM','KILOGRAM'].includes(row.unit));assert.ok(row.code&&row.code.trim()===row.code&&row.code.length<=25);assert.ok(row.name?.trim()&&row.name.length<=127);return {...row};});
 assert.equal(new Set(rows.map(row=>row.code.toUpperCase())).size,rows.length);
 return {database:source.database,extractedAt:source.at,sourceHash:digest(source),rows};
}
export async function applyRawPlan(manager,plan){
 const lock=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");assert.ok(Number(lock[0].result)>=0,'Yazma kilidi alınamadı.');
 const pending=[];let skipped=0;
 for(const row of plan.rows){
  const previous=await manager.findOneBy(ProductionCard,{code:row.code});
  if(previous){const details=JSON.parse(previous.dataJson);assert.ok(previous.stage==='raw'&&previous.code===row.code&&previous.nameTr===row.name&&previous.unit==='KG'&&details.source?.kind==='mikro-raw-test'&&details.source.sourceHash===plan.sourceHash,`Mevcut karta müdahale edilmedi: ${row.code}`);skipped++;continue;}
  assert.equal(await manager.existsBy(ProductEntity,{code:row.code}),false,`Mamul koduyla çakışma: ${row.code}`);
  pending.push({id:randomUUID(),stage:'raw',code:row.code,identityKey:digest({stage:'raw',code:row.code}),nameTr:row.name,unit:'KG',material:'RAW',dataJson:JSON.stringify({selection:'by-blank',source:{kind:'mikro-raw-test',database:plan.database,extractedAt:plan.extractedAt,sourceHash:plan.sourceHash,code:row.code,name:row.name,unit:row.unit,stockType:row.stockType}}),active:!row.inactive&&!row.cancelled,revision:1,updatedAt:new Date()});
 }
 if(pending.length)await manager.insert(ProductionCard,pending);
 const summary={created:pending.length,skipped,sourceHash:plan.sourceHash,sourceDatabase:plan.database,at:new Date().toISOString()};
 if(pending.length)await manager.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'RAW_MATERIAL_TEST_IMPORTED',detailsJson:JSON.stringify(summary),createdAt:new Date()});
 return summary;
}
