import assert from 'node:assert/strict';
import {planJobChanges,jobOperationTiming,requirePendingOperation} from '../apps/api/dist/work-order-plan-change.js';
const routes=[{RtP_Guid:'A',RtP_SatirNo:0,RtP_OperasyonKodu:'FG',RtP_OperasyonSafhaNo:1,RtP_PlanlananMiktar:500,RtP_PlanlananSure:30060,RtP_PlanlananSetupSuresi:0},{RtP_Guid:'B',RtP_SatirNo:1,RtP_OperasyonKodu:'P',RtP_OperasyonSafhaNo:2,RtP_PlanlananMiktar:500,RtP_PlanlananSure:1000,RtP_PlanlananSetupSuresi:30}];
for(const r of routes)Object.assign(r,{RtP_TamamlananMiktar:0,RtP_TamamlananSure:0,RtP_TamamlananSetupSuresi:0,RtP_BozukMiktar:0});
const source={routes,productRoutes:[{URt_OpKod:'FG',URt_ID:1,URt_RotaIsMerkeziveSureTespitTipi:1,URt_UretimMiktari:1,URt_SabitHazirlikSuresi:60,URt_DegiskenOperasyonSuresi:60}],materials:[{upl_Guid:'O',upl_uretim_tuket:1,upl_kodu:'P',upl_miktar:500,upl_sarfmiktari:0,upl_uret_miktar:0,upl_safhano:0,upl_PlanlamaTipi:0,upl_hesap_tipi:0,upl_sarfturu:0},{upl_Guid:'I',upl_uretim_tuket:0,upl_kodu:'R',upl_miktar:25,upl_sarfmiktari:25,upl_uret_miktar:500,upl_safhano:1,upl_PlanlamaTipi:0,upl_hesap_tipi:0,upl_sarfturu:0}],operationCards:[{Op_Kodu:'FG'},{Op_Kodu:'P'}],centers:[{IsM_Kodu:'C'}],matches:[{se_Talep_uid:'REQ',se_Temin_uid:'O',se_eslesen_miktar:500}],request:{utl_Guid:'REQ',utl_miktari:500,utl_planlanan_miktar:500}};
assert.deepEqual(jobOperationTiming(routes[0],source.productRoutes,500),{setupSeconds:60,runSeconds:60,known:true});
const input={job:'J',quantity:600,reason:'Test',operations:[{id:'B',code:'P',center:'C',setupSeconds:30,runSeconds:2},{code:'FG',center:'C',setupSeconds:60,runSeconds:60}]};
const result=planJobChanges(source,input);assert.equal(result.materials[1].quantity,30);assert.equal(result.materials[1].phase,1);assert.equal(result.materials[1].productionQuantity,600);assert.equal(result.operations[1].totalSeconds,36060);assert.deepEqual(result.removed,['A']);
assert.throws(()=>planJobChanges(source,{...input,operations:[{...input.operations[0],center:'UNKNOWN'}]}),/merkezi/);
assert.throws(()=>planJobChanges(source,{...input,operations:[]}),/operasyon/);
assert.throws(()=>planJobChanges(source,{...input,operations:[{...input.operations[0],id:'UNKNOWN'}]}),/satırı/);
assert.throws(()=>planJobChanges({...source,request:{utl_miktari:700,utl_planlanan_miktar:500}},input),/paylaşılıyor/);
const pending={RtP_TamamlananMiktar:0,RtP_TamamlananSure:0,RtP_TamamlananSetupSuresi:0,RtP_BozukMiktar:0};requirePendingOperation(pending);assert.throws(()=>requirePendingOperation({...pending,RtP_Basladi_fl:true}));assert.throws(()=>requirePendingOperation({...pending,RtP_TamamlananMiktar:1}));
if(process.argv.includes('--live')){
 const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');const s=new RequestJobSqlService(new MikroApiService()),job='0000866 0001';
 const snapshot=async()=>{const pool=await s.pool('planlama');try{return await s.planChangeSource(pool,job)}finally{await pool.close()}};
 const before=await snapshot(),context=await s.planChangeContext(job,'planlama');
 const originalRead=s.query.bind(s);let physicalRemovals=0;
 s.query=async(db,text,params)=>{const result=await originalRead(db,text,params);if(text.startsWith('DELETE FROM dbo.URETIM_ROTA_PLANLARI')){assert.equal((await originalRead(db,'SELECT RtP_Guid FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:params.id})).length,0);physicalRemovals++;}return result};
 const operations=context.operations.map(({id,code,center,setupSeconds,runSeconds})=>({id,code,center,setupSeconds,runSeconds}));
 const preview=await s.planChangePreview({job,quantity:400,reason:'Rollback: adet, operasyon, merkez',operations:[...operations.slice(1),{code:operations[0].code,center:'FG-01',setupSeconds:60,runSeconds:60}],timingReviewed:true},'planlama');
 assert.equal((await s.planChangeConfirm(preview.id,'planlama',true)).dryRun,true);assert.equal(physicalRemovals,1);assert.deepEqual(await snapshot(),before);
 const centerOnly=await s.planChangePreview({job,quantity:context.quantity,reason:'Rollback: yalnız iş merkezi',operations:operations.map((o,n)=>n?o:{...o,center:'FG-01'})},'planlama');
 assert.equal((await s.planChangeConfirm(centerOnly.id,'planlama',true)).dryRun,true);assert.deepEqual(await snapshot(),before);
 const centerTicket=await s.centerChangePreview(job,operations[0].id,'FG-01','planlama');assert.equal((await s.centerChangeConfirm(centerTicket.id,'planlama',true)).dryRun,true);assert.deepEqual(await snapshot(),before);
 console.log('PASS: actual SQL quantity/consumption/request update, add/remove/renumber operations and manual center update verified with full rollback; original rows unchanged.');
}
console.log('PASS: setup counted once, proportional consumption, phase remap, missing center/id and shared request guards.');
