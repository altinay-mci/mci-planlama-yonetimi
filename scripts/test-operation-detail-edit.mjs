import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DataSource} from '../apps/api/node_modules/typeorm/index.mjs';
import {databaseOptions} from '../apps/api/dist/database.js';
import {ProductionService} from '../apps/api/dist/production.service.js';
import {ProductionReferenceSync} from '../apps/api/dist/production-reference-sync.js';
import {ProductionReference} from '../apps/api/dist/production.entities.js';
import {operationDetailInput} from '../apps/api/dist/production-reference-input.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {mikroTestClient,sqlText} from './mikro-test-client.mjs';
assert(operationDetailInput.safeParse({operationCode:'TG',label:'Detail',workCenterType:'group',workCenterCode:'T'}).success);
if(!process.argv.includes('--live'))throw Error('Use --live for guarded test-firm roundtrip');
const remote=await mikroTestClient();assert.equal((await remote.read('SELECT DB_NAME() db'))[0].db,'MikroDesktop_SBACNC_TEST');
const data=new DataSource(databaseOptions);await data.initialize();let createdId;const rollback=new Error('ROLLBACK_TEST');
try{
 await assert.rejects(data.transaction(async manager=>{
  const scoped={manager,transaction:fn=>fn(manager)},production=new ProductionService(scoped),sync=new ProductionReferenceSync(scoped,new MikroApiService());
  const center=(await remote.read("SELECT TOP 1 IsM_Kodu code FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0 ORDER BY IsM_Kodu"))[0].code;
  const operation='TG',label='MCi test '+randomUUID().slice(0,8);
  const refs=await production.addOperationDetail({operationCode:operation,label,workCenterType:'group',workCenterCode:'T',fields:{Opd_Oncelik:255,Opd_Asgari_Miktar:1000000000,Opd_Azami_Miktar:0,Opd_UretimMiktari:7,Opd_SabitOperasyonSuresi:19}},'planlama');
  createdId=refs.operations.find(o=>o.code===operation).details.find(d=>d.label===label).id;
  await sync.sync('detail',operation,createdId,'planlama');
  let detail=(await sync.details(operation,'planlama')).items.find(d=>d.id===createdId);assert(detail.baselineHash);assert.equal(detail.workCenterCode,'T');
  // A verified local snapshot must not override subsequent current Mikro values.
  const local=await manager.findOneByOrFail(ProductionReference,{kind:'operation',code:operation}),cache=JSON.parse(local.dataJson),entry=cache.localDetails.find(d=>d.id===createdId);
  entry.workCenterCode='STALE';entry.label='STALE';entry.fields={Opd_Oncelik:1};local.dataJson=JSON.stringify(cache);await manager.save(local);
  detail=(await sync.details(operation,'planlama')).items.find(d=>d.id===createdId);assert.equal(detail.workCenterCode,'T');assert.equal(detail.label,label);assert.equal(detail.fields.Opd_Oncelik,255);
  const fields=Object.fromEntries(Object.entries(detail.fields).filter(([key])=>!['Opd_UretimMiktari','Opd_SabitOperasyonSuresi'].includes(key)));
  await sync.updateDetail({operationCode:operation,detailId:createdId,label:label+' edited',workCenterType:'center',workCenterCode:center,fields:{...fields,Opd_Oncelik:254},revision:detail.revision,baselineHash:detail.baselineHash},'planlama');
  // Unsynced local edits are shown deliberately while preserving the current remote baseline.
  detail=(await sync.details(operation,'planlama')).items.find(d=>d.id===createdId);assert.equal(detail.workCenterCode,center);assert.equal(detail.fields.Opd_Oncelik,254);
  await sync.sync('detail',operation,createdId,'planlama');await sync.sync('detail',operation,createdId,'planlama');
  const rows=await remote.read('SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_Guid='+sqlText(createdId));assert.equal(rows.length,1);const r=rows[0];
  assert.equal(r.Opd_IsmerkeziorGrupKod,center);assert.equal(Number(r.Opd_ismerkezi_tipi),0);assert.equal(Number(r.Opd_Oncelik),254);assert.equal(r.Opd_special1,label+' edited');
  assert.equal(Number(r.Opd_SabitHazirlikSuresi),0);assert.equal(Number(r.Opd_OperasyonSuresi),1);assert.equal(Number(r.Opd_UretimMiktari),7);assert.equal(Number(r.Opd_SabitOperasyonSuresi),19);
  const reopened=(await sync.details(operation,'planlama')).items.find(d=>d.id===createdId);assert.equal(reopened.workCenterCode,center);assert.equal(reopened.fields.Opd_Oncelik,254);assert(!reopened.pendingFields);
  await assert.rejects(()=>sync.updateDetail({operationCode:operation,detailId:createdId,label,workCenterType:'group',workCenterCode:'T',fields,revision:0,baselineHash:'stale'},'planlama'),/değişti/);
  throw rollback;
 }),e=>e===rollback);
 console.log('PASS: real Mikro detail create/update/readback/retry, fresh remote fields, pending edit display, omitted durations preserved, stale baseline rejected.');
}finally{
 try{if(createdId){const rows=await remote.read('SELECT Opd_Guid FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_Guid='+sqlText(createdId));if(rows.length){assert.equal(rows.length,1);await remote.call('KayitKaydetV2',{Tablo:[{No:'135',KayitTipi:'2'}],Kayit:[{Opd_Guid:createdId}]});}assert.equal((await remote.read('SELECT Opd_Guid FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_Guid='+sqlText(createdId))).length,0);}console.log('Temporary Mikro detail removed; local transaction rolled back; existing records preserved.');}finally{await data.destroy()}
}
