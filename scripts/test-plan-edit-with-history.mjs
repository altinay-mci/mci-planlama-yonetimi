import assert from 'node:assert/strict';
import {planJobChanges,planQuantityBounds,materialStatusPlanUpdates} from '../apps/api/dist/work-order-plan-change.js';
const op=(id,code,phase)=>({RtP_Guid:id,RtP_SatirNo:phase-1,RtP_OperasyonKodu:code,RtP_OperasyonSafhaNo:phase,RtP_PlanlananMiktar:10,RtP_PlanlananSure:100,RtP_PlanlananSetupSuresi:5,RtP_PlanlananIsMerkezi:'C',RtP_TamamlananMiktar:0,RtP_TamamlananSure:0,RtP_TamamlananSetupSuresi:0,RtP_BozukMiktar:0});
const material=(id,kind,code,q,phase)=>({upl_Guid:id,upl_uretim_tuket:kind,upl_kodu:code,upl_miktar:q,upl_sarfmiktari:kind?0:q,upl_uret_miktar:kind?0:10,upl_safhano:phase,upl_PlanlamaTipi:0,upl_hesap_tipi:0,upl_sarfturu:0});
const source={routes:[op('A','FG',1),op('B','P',2)],materials:[material('O',1,'OUT',10,2),material('I',0,'IN',10,1)],operationCards:[{Op_Kodu:'FG'},{Op_Kodu:'P'},{Op_Kodu:'KO'}],centers:[{IsM_Kodu:'C'}],productRoutes:[],movements:[{sth_stok_kod:'IN',sth_tip:1,sth_miktar:10}],receipts:[],matches:[{se_Temin_uid:'O',se_eslesen_miktar:10}],request:null};
const edit={job:'J',quantity:10,reason:'Test',operations:[{id:'A',code:'FG',center:'C',setupSeconds:5,runSeconds:10},{code:'KO',center:'C',setupSeconds:0,runSeconds:0}]};
assert.equal(planQuantityBounds(source).minimumQuantity,10);assert(!planQuantityBounds(source).quantityLocked);
assert.throws(()=>planJobChanges(source,{...edit,quantity:9}),/en az 10/);
const plan=planJobChanges(source,edit);assert.equal(plan.operations[0].phase,1);assert.equal(plan.operations[1].phase,3);assert.equal(plan.materials[0].phase,3);assert.deepEqual(plan.removed,['B']);
const started={...source,receipts:[{OpT_RotaPlan_uid:'A'}]};assert(planQuantityBounds(started).quantityLocked);assert(planJobChanges(started,edit).operations[0].frozen);
assert.throws(()=>planJobChanges(started,{...edit,quantity:11}),/toplam adet/);
assert.throws(()=>planJobChanges(started,{...edit,operations:edit.operations.slice(1)}),/kaldırılamaz/);
assert.throws(()=>planJobChanges(started,{...edit,operations:[{...edit.operations[0],setupSeconds:99},edit.operations[1]]}),/korunmalı/);
const statusSource={materials:source.materials,materialStatus:[{ish_Guid:'ZERO',ish_stok_hizm_gider:0,ish_stokhizm_gid_kod:'IN',ish_plan_sevkmiktar:0},{ish_Guid:'PLAN',ish_stok_hizm_gider:0,ish_stokhizm_gid_kod:'IN',ish_plan_sevkmiktar:10}]};
const updates=materialStatusPlanUpdates(statusSource,{oldQuantity:10,quantity:11,materials:[{id:'I',code:'IN',quantity:11,before:10}]});assert.equal(updates.length,1);assert.equal(updates[0].row.ish_Guid,'PLAN');assert.equal(updates[0].values.ish_plan_sevkmiktar,11);
if(process.argv.includes('--live')){
 const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');const service=new RequestJobSqlService(new MikroApiService()),job='001470 012';
 const snapshot=async()=>{const pool=await service.pool('planlama');try{return await service.planChangeSource(pool,job)}finally{await pool.close()}};
 const before=await snapshot(),context=await service.planChangeContext(job,'planlama');assert.equal(context.minimumQuantity,10);assert.equal(context.quantityLocked,false);assert(before.movements.length>0);
 const operations=context.operations.map(({id,code,center,setupSeconds,runSeconds})=>({id,code,center,setupSeconds,runSeconds}));
 const ticket=await service.planChangePreview({job,quantity:context.quantity,reason:'Regresyon: stok çıkışı olan iş emrini düzenle',operations:[operations[0],{code:'KO',center:'KO-01',setupSeconds:0,runSeconds:0}]},'planlama');
 assert.equal((await service.planChangeConfirm(ticket.id,'planlama',true)).dryRun,true);assert.deepEqual(await snapshot(),before);
 console.log('PASS: reported job 001470 012 opens; operation add/remove executed on SQL and rolled back, full stock/receipt/allocation and plan history unchanged.');
}
console.log('PASS: issued/allocated quantity floor, pending edits with movement history, stable phase IDs, frozen-operation protection and single-target status delta.');
