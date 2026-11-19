import assert from 'node:assert/strict';
import {validateJobDeletion,jobDeletionSource} from '../apps/api/dist/work-order-delete.js';
const base=()=>({header:{is_EmriDurumu:1,is_BaglantiTipi:0},materials:[],routes:[],matches:[],request:null,movements:[],receipts:[],children:[]});
assert(validateJobDeletion(base()));
for(const key of ['movements','receipts','children']){const s=base();s[key]=[{}];assert.throws(()=>validateJobDeletion(s),/silinemez/)}
for(const field of ['is_kilitli','is_hidden']){const s=base();s.header[field]=true;assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.header.is_EmriDurumu=2;assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.routes=[{RtP_Basladi_fl:true}];assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.materials=[{upl_rezervasyon_miktari:1,upl_rezerveden_teslim_edilen:0}];assert.throws(()=>validateJobDeletion(s));}
{const s=base();s.request={utl_Guid:'R',utl_planlanan_miktar:500};s.header.is_BaglantiTipi=2;s.materials=[{upl_Guid:'O',upl_uretim_tuket:1,upl_miktar:500,upl_rezervasyon_miktari:0,upl_rezerveden_teslim_edilen:0}];s.matches=[{se_Talep_TabloId:5,se_Temin_TabloId:3,se_Talep_uid:'R',se_Temin_uid:'O',se_eslesen_miktar:500,se_teslim_miktar:0}];assert(validateJobDeletion(s));s.request.utl_planlanan_miktar=400;assert.throws(()=>validateJobDeletion(s),/bağlantısı/);}
if(process.argv.includes('--live')){
 const {RequestJobSqlService}=await import('../apps/api/dist/request-job-sql.service.js');const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');
 const s=new RequestJobSqlService(new MikroApiService()),job=process.env.TEST_DELETE_JOB||'MCI0000019 0001';
 const snapshot=async()=>{const p=await s.pool('planlama');try{return await jobDeletionSource((q,params)=>s.query(p,q,params),job,true)}finally{await p.close()}};
 const before=await snapshot();
 const p=await s.deletePreview(job,'planlama');assert.equal((await s.deleteConfirm(p.id,'planlama',true)).dryRun,true);assert.deepEqual(await snapshot(),before);
 console.log('PASS: test-firm SQL deletion transaction verified and rolled back; actual job retained.');
}
console.log('PASS: unprocessed active/planned jobs allowed; movements, production, reservations, closed/locked jobs and mismatched request links blocked.');
