import assert from 'node:assert/strict';
import {validateJobDeletion,jobDeletionSource,deleteJobUserFields} from '../apps/api/dist/work-order-delete.js';
const base=()=>({header:{is_EmriDurumu:1,is_BaglantiTipi:0},materials:[],routes:[],matches:[],request:null,movements:[],receipts:[],children:[]});
assert(validateJobDeletion(base()));
{const s=base();s.userFields=[{Record_uid:'job-id'}];assert(validateJobDeletion(s));}
for(const key of ['movements','receipts','children']){const s=base();s[key]=[{}];assert.throws(()=>validateJobDeletion(s),/silinemez/)}
for(const field of ['is_kilitli','is_hidden']){const s=base();s.header[field]=true;assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.header.is_EmriDurumu=2;assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.routes=[{RtP_Basladi_fl:true}];assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.materials=[{upl_rezervasyon_miktari:1,upl_rezerveden_teslim_edilen:0}];assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.request={utl_Guid:'R',utl_planlanan_miktar:500};s.header.is_BaglantiTipi=2;s.materials=[{upl_Guid:'O',upl_uretim_tuket:1,upl_miktar:500,upl_rezervasyon_miktari:0,upl_rezerveden_teslim_edilen:0}];s.matches=[{se_Talep_TabloId:5,se_Temin_TabloId:3,se_Talep_uid:'R',se_Temin_uid:'O',se_eslesen_miktar:500,se_teslim_miktar:0}];assert(validateJobDeletion(s));s.request.utl_planlanan_miktar=400;assert.throws(()=>validateJobDeletion(s),/bağlantısı/);}
// The same source guard runs at preview and again inside the delete transaction.
// Custom data participates in the fingerprint and backup. Changes after preview invalidate confirmation.
for(const purge of [false,true]){
 let tableExists=true,hasCustom=false;const queries=[];
 const read=async(query,params={})=>{
  assert.match(query,/^SELECT\s/i);queries.push(query);
  if(query.startsWith('SELECT * FROM dbo.ISEMIRLERI WHERE'))return [{...base().header,is_Guid:'job-guid',is_Kod:'JOB'}];
  if(query.includes('OBJECT_ID'))return [{id:tableExists?123:null}];
  if(query.includes('FROM dbo.ISEMIRLERI_USER')){assert.equal(params.id,'job-guid');assert.match(query,/WITH\(UPDLOCK,HOLDLOCK\)/);assert.match(query,/SELECT \*/);return hasCustom?[{Record_uid:'job-guid',Statu:'Kontrol',Aciklama:'Yedeklenecek alan'}]:[];}
  return [];
 };
 const previewSource=await jobDeletionSource(read,'JOB',purge);assert(previewSource);
 hasCustom=true;
 const changedSource=await jobDeletionSource(read,'JOB',purge);assert.notDeepEqual(changedSource,previewSource);
 assert.equal(changedSource.userFields[0].Aciklama,'Yedeklenecek alan');
 // Firms without this optional table remain supported and never query the missing table.
 tableExists=false;queries.length=0;
 assert(await jobDeletionSource(read,'JOB',purge));
 assert(!queries.some(q=>q.includes('FROM dbo.ISEMIRLERI_USER')));
}
{
 const statements=[],source={header:{is_Guid:'only-this-job'},userTableExists:true};
 await deleteJobUserFields(async(q,p)=>{statements.push(q);assert.equal(p.id,'only-this-job');return [];},source);
 assert.match(statements[0],/^DELETE FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id$/);
 assert.match(statements[1],/^SELECT TOP 1 Record_uid/);
 await assert.rejects(()=>deleteJobUserFields(async q=>q.startsWith('SELECT')?[{Record_uid:'only-this-job'}]:[],source),/silinmesi doğrulanamadı/);
 await deleteJobUserFields(async()=>{throw Error('Missing optional table must not be queried');},{...source,userTableExists:false});
}
if(process.argv.includes('--live')){
 const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');
 const s=new RequestJobSqlService(new MikroApiService()),job=process.env.TEST_DELETE_JOB||'MCI0000019 0001';
 const snapshot=async()=>{const p=await s.pool('planlama');try{return await jobDeletionSource((q,params)=>s.query(p,q,params),job,true)}finally{await p.close()}};
 const before=await snapshot();
 const p=await s.deletePreview(job,'planlama');assert.equal((await s.deleteConfirm(p.id,'planlama',true)).dryRun,true);assert.deepEqual(await snapshot(),before);
 console.log('PASS: test-firm SQL deletion transaction verified and rolled back; actual job retained.');
}
console.log('PASS: custom USER data included in fingerprint/backup and deleted by exact job GUID with readback; missing optional table supported; movement, reservation, closed/locked and shared request guards retained.');
