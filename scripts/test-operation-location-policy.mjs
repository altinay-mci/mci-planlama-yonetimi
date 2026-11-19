import assert from 'node:assert/strict';
import {resolveOperationLocation} from '../packages/core/dist/operation-location.js';
import {jobOperationLocations,operationLocationDetails,readOperationLocationCatalog} from '../apps/api/dist/operation-location.js';
import {visualRecipePlan} from '../apps/api/dist/request-visual-plan.js';
import {applyVisualRouteTimes} from '../apps/api/dist/visual-route-timing.js';
import {ProductionRoutes} from '../apps/api/dist/production-routes.js';
const raw={Opd_Guid:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',Opd_OpKodu:'TG',Opd_SatirNo:0,Opd_ismerkezi_tipi:1,Opd_IsmerkeziorGrupKod:'T',Opd_Oncelik:1,Opd_Asgari_Miktar:0,Opd_Azami_Miktar:0,Opd_SabitHazirlikSuresi:864000,Opd_OperasyonSuresi:2592000};
const details=operationLocationDetails([raw]),centers=[{IsM_Kodu:'C1',IsM_GrupKodu1:'T'},{IsM_Kodu:'C2',IsM_GrupKodu1:'T'}];
assert.equal(resolveOperationLocation('TG',10,details).detail.workCenterCode,'T');
assert(resolveOperationLocation('MISSING',10,details).issue);assert(resolveOperationLocation('TG',10,[{...details[0],workCenterCode:''}]).issue);
const conflict=[details[0],{...details[0],id:'other',line:1,workCenterCode:'OTHER'}];assert(resolveOperationLocation('TG',10,conflict).issue);assert.equal(resolveOperationLocation('TG',10,conflict,'other').detail.workCenterCode,'OTHER');
assert.equal(resolveOperationLocation('TG',10,[details[0],{...conflict[1],priority:2}]).detail.workCenterCode,'T');
const ranges=[{...details[0],maxQuantity:99},{...conflict[1],minQuantity:100}];assert.equal(resolveOperationLocation('TG',100,ranges).detail.workCenterCode,'OTHER');assert(resolveOperationLocation('TG',100,ranges,details[0].id).issue);
const quantity=10;
for(const [product,setup,run,expected] of [['M03',60,20,260],['M22',120,80,920]]){
 const step={operationCode:'TG',description:product,workCenterType:'center',workCenterCode:'OLD-WRONG',setupSeconds:setup,runSeconds:run};
 const located=jobOperationLocations(product,quantity,[step],[raw],centers,['T']);assert.equal(located[0].setupSeconds,setup);assert.equal(located[0].runSeconds,run);assert.equal(located[0].workCenterCode,'T');assert.deepEqual(located[0].eligibleCenters,['C1','C2']);
 const routes=applyVisualRouteTimes(product,[{URt_OpKod:'TG',URt_ID:1,URt_BagliRotaID:0}],[step],quantity);assert.equal(routes[0].URt_SabitHazirlikSuresi+routes[0].URt_DegiskenOperasyonSuresi*quantity,expected);
 const plan=visualRecipePlan(product,{is_IsemriTipi:0},[{upl_uretim_tuket:1,upl_kodu:product,upl_miktar:quantity},{upl_uretim_tuket:0,upl_PlanlamaTipi:0,upl_sarfturu:0,upl_hesap_tipi:0}],[{}],[{rec_tuketim_kod:'IN',rec_depono:5,rec_safha_no:1,rec_tuketim_miktar:1,rec_anamiktar:1}],routes,located,centers);assert.equal(plan.plans[0].RtP_PlanlananIsMerkezi,'');assert.equal(plan.plans[0].RtP_OperasyonDetayPtr,0);
 const catalog={details,groups:[{code:'T',name:'Diş açma',groups:[]}],workCenters:[{code:'C1',name:'C1',groups:['T']}]};
 const recipe=new ProductionRoutes({},async()=>catalog);const saved=await recipe.validate([step],{find:async()=>[{kind:'operation',code:'TG'}]},null,quantity);assert.equal(saved[0].workCenterCode,'T');assert.equal(saved[0].setupSeconds,setup);assert.equal(saved[0].runSeconds,run);
 assert.equal(jobOperationLocations(product,quantity,[step],[raw],[centers[0]],['T'])[0].workCenterCode,'T');
}
assert.throws(()=>jobOperationLocations('P',10,[{operationCode:'TG'}],[raw],[],['T']),/aktif iş merkezi/);
// Some operations have a direct center rather than a group. This remains a valid native plan source.
{
 const step={operationCode:'TG',workCenterType:'group',workCenterCode:'OLD',setupSeconds:60,runSeconds:20};
 const located=jobOperationLocations('DIRECT',10,[step],[{...raw,Opd_ismerkezi_tipi:0,Opd_IsmerkeziorGrupKod:'C2',Opd_SatirNo:3}],centers,['T']);
 assert.equal(located[0].workCenterType,'center');assert.equal(located[0].workCenterCode,'C2');assert.equal(located[0].operationDetailLine,3);assert.deepEqual(located[0].eligibleCenters,['C2']);
 const routes=[{URt_OpKod:'TG',URt_ID:1,URt_BagliRotaID:0}];
 const plan=visualRecipePlan('DIRECT',{is_IsemriTipi:0},[{upl_uretim_tuket:1,upl_kodu:'DIRECT',upl_miktar:10},{upl_uretim_tuket:0,upl_PlanlamaTipi:0,upl_sarfturu:0,upl_hesap_tipi:0}],[{}],[{rec_tuketim_kod:'IN',rec_depono:5,rec_safha_no:1,rec_tuketim_miktar:1,rec_anamiktar:1}],routes,located,centers);
 assert.equal(plan.plans[0].RtP_PlanlananIsMerkezi,'C2');assert.equal(plan.plans[0].RtP_OperasyonDetayPtr,3);assert.equal(located[0].runSeconds,20);
}
if(process.argv.includes('--live')){
 const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');
 const mikro=new MikroApiService(),catalog=await mikro.transferSession('planlama',undefined,c=>readOperationLocationCatalog(q=>c.read(q)));assert(resolveOperationLocation('TG',10,catalog.details).detail);console.log('Live TG group:',resolveOperationLocation('TG',10,catalog.details).detail.workCenterCode);
 const s=new RequestJobSqlService(mikro),pool=await s.pool('planlama');let base,route;
 try{base=(await s.query(pool,'SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:'08999503-40f4-4c2f-8122-57599b0869c1'}))[0];route=(await s.query(pool,'SELECT TOP 1 * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu=@code AND URt_iptal=0 ORDER BY URt_SatirNo',{code:base.utl_Stok_kodu}))[0];}finally{await pool.close()}
 const original=RequestJobSqlService.prototype.query,insert=RequestJobSqlService.prototype.insert;const {randomUUID}=await import('node:crypto');
 let virtual,step,recorded=[];
 RequestJobSqlService.prototype.query=async function(db,text,params={}){
  if(params.id===virtual.utl_Guid){if(text.startsWith('SELECT * FROM dbo.URETIM_TALEPLERI'))return [virtual];if(text.startsWith('UPDATE dbo.URETIM_TALEPLERI'))return [];if(text.startsWith('SELECT utl_planlanan_miktar'))return [{planned:500}];}
  if(params.code===base.utl_Stok_kodu&&text.startsWith('SELECT * FROM dbo.URUN_ROTALARI'))return [{...route,URt_OpKod:'TG',URt_ID:1,URt_BagliRotaID:0,URt_cinsi:0,URt_SabitOperasyonSuresi:0,URt_UretimMiktari:1,URt_OperasyonSureCarpani:1,URt_OperasyonTekrarSayisi:0}];
  return original.call(this,db,text,params);
 };
 RequestJobSqlService.prototype.insert=async function(db,table,row){await insert.call(this,db,table,row);if(table==='URETIM_ROTA_PLANLARI')recorded.push(row)};
 try{for(const [label,setup,run] of [['M03',60,20],['M22',120,80]]){
  virtual={...base,utl_Guid:randomUUID().toUpperCase(),utl_evrak_seri:'TEST',utl_evrak_sira:999,utl_miktari:500,utl_planlanan_miktar:0,utl_kapat_fl:false};step={operationCode:'TG',description:label,workCenterType:'center',workCenterCode:'WRONG',setupSeconds:setup,runSeconds:run};recorded=[];
  const fakeData={query:async()=>[{id:randomUUID(),revision:1,stepsJson:JSON.stringify([step]),updatedAt:'2026-11-18'}]};
  // Stable local snapshot identity for preview fingerprint and confirm.
  const local=await fakeData.query();fakeData.query=async()=>local;
  const worker=new RequestJobSqlService(mikro,fakeData),p=await worker.preview(virtual.utl_Guid,'planlama');assert.equal(p.summary.operationLocations[0].code,'T');assert.equal(p.summary.operationSeconds[0],setup+run*500);
  assert.equal((await worker.confirm(p.id,'planlama',true)).dryRun,true);assert.equal(recorded.length,1);assert.equal(recorded[0].RtP_PlanlananSure,setup+run*500);assert.equal(recorded[0].RtP_PlanlananIsMerkezi,'');assert.equal(recorded[0].RtP_OperasyonDetayPtr,resolveOperationLocation('TG',500,catalog.details).detail.line);
 }
 }finally{RequestJobSqlService.prototype.query=original;RequestJobSqlService.prototype.insert=insert}
 console.log('PASS: two product-duration fixtures use live TG group T and real SQL job inserts; explicit product seconds verified; all test inserts rolled back.');
}
console.log('PASS: per-product seconds preserved, operation-detail location authoritative, quantity/priority/ambiguity guards, no arbitrary machine assignment.');
