import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {firstJobRecords,accountingFields} from '../apps/api/dist/request-first-job.js';
import {visualRecipePlan} from '../apps/api/dist/request-visual-plan.js';
const params=Object.fromEntries(Object.values(accountingFields).map(([,p])=>[p,'']));
const group={ismuh_kod:'G',...Object.fromEntries(Object.values(accountingFields).map(([g])=>[g,'710.TEST']))};
const defaults=firstJobRecords({}, {},null,params);
assert.equal(defaults.header.is_Muhgrup_kodu,'');assert.equal(defaults.header.is_StokBirikMuhKod,'');
assert.equal(firstJobRecords({uru_Muhgrup_kodu:'G'},{},group,params).header.is_StokBirikMuhKod,'710.TEST');
assert.throws(()=>firstJobRecords({uru_Muhgrup_kodu:'missing'},{},group,params),/grubu/);
assert.throws(()=>firstJobRecords({},{},null,null),/parametreleri/);
const recipes=[{rec_tuketim_kod:'R',rec_depono:2,rec_safha_no:1,rec_tuketim_miktar:.05,rec_anamiktar:1},{rec_tuketim_kod:'R',rec_depono:3,rec_safha_no:2,rec_tuketim_miktar:.1,rec_anamiktar:1}];
const materials=[{...defaults.material,upl_uretim_tuket:1,upl_kodu:'NEW',upl_miktar:500,upl_depno:5},...recipes.map(()=>({...defaults.material}))];
const plan=visualRecipePlan('NEW',defaults.header,materials,[defaults.plan],recipes,[{URt_OpKod:'CUT',URt_ID:1,URt_BagliRotaID:0}],[{workCenterType:'center',workCenterCode:'C'}],[{IsM_Kodu:'C'}]);
assert.deepEqual(plan.materials.map(m=>m.upl_miktar),[500,25,50]);
assert.deepEqual(plan.materials.map(m=>m.upl_satirno),[0,1,2]);assert.deepEqual(plan.materials.map(m=>m.upl_depno),[5,2,3]);assert.equal(plan.plans[0].RtP_PlanlananIsMerkezi,'C');
if(process.argv.includes('--live')){
 const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');
 const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');
 const {default:data}=await import('../apps/api/dist/database.js');await data.initialize();
 const service=new RequestJobSqlService(new MikroApiService(),data),request='08999503-40f4-4c2f-8122-57599b0869c1';
 async function state(){const p=await service.pool('planlama');try{return {request:await service.query(p,'SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:request}),jobs:await service.query(p,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id',{id:request}),matches:await service.query(p,'SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id',{id:request})}}finally{await p.close()}}
 try{
  const before=await state();assert.equal(before.request[0].utl_evrak_sira,19);assert.equal(before.request[0].utl_miktari,500);
  // If the user has already completed MCI 19, exercise an in-memory request identity.
  // The job inserts still execute on test SQL and are always rolled back.
  const original=RequestJobSqlService.prototype.query,virtualId=randomUUID().toUpperCase();
  const virtual={...before.request[0],utl_Guid:virtualId,utl_evrak_seri:'TEST',utl_evrak_sira:999,utl_planlanan_miktar:0,utl_kapat_fl:false};
  const active=before.jobs.length>0;
  RequestJobSqlService.prototype.query=async function(db,text,params={}){
   if(text.includes('SELECT TOP 30 h.*'))throw Error('Historical job dependency returned');
   if(active&&params.id===virtualId){
    if(text.startsWith('SELECT * FROM dbo.URETIM_TALEPLERI'))return [virtual];
    if(text.startsWith('UPDATE dbo.URETIM_TALEPLERI'))return [];
    if(text.startsWith('SELECT utl_planlanan_miktar'))return [{planned:500}];
   }
   return original.call(this,db,text,params);
  };
  try{
   const ticket=await service.preview(active?virtualId:request,'planlama');assert.equal(ticket.summary.number,active?999:19);assert.equal(ticket.summary.quantity,500);assert.equal(ticket.summary.materials[0].quantity,25);
   assert.equal((await service.confirm(ticket.id,'planlama',true)).dryRun,true);
  }finally{RequestJobSqlService.prototype.query=original}
  assert.deepEqual(await state(),before);
  console.log('PASS: first-job real SQL creation verified with transaction rollback; MCI 19 request and linked records unchanged.');
 }finally{await data.destroy()}
}
console.log('PASS: first job without history, explicit accounting group/company defaults, missing definitions rejected, duplicate input lines retain quantities and depots.');
