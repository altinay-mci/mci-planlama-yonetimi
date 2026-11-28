import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {PlanningJobsService} from '../apps/api/dist/planning-jobs.service.js';
import {mikroSqlSettings} from '../apps/api/dist/mikro-sql-settings.js';
assert(process.argv.includes('--apply'));
const fixture=JSON.parse(await readFile('.local/sql-record-audit/receipt-close-fixture.json','utf8'));
const manifest=JSON.parse(await readFile(fixture.folder+'/manifest.json','utf8'));
assert.equal(manifest.job,'MC7C219B4A0DDABB4EA4EF4A');assert.equal(manifest.code,'180748333180105');assert.equal(manifest.quantity,2);
const folder=resolve('.local/sql-record-audit','production-receipt-close-'+Date.now());await mkdir(folder,{recursive:true});
const save=(name,v)=>writeFile(resolve(folder,name+'.json'),JSON.stringify(v,null,2));
const owned=JSON.parse(await readFile(fixture.folder+'/owned-record-ids.json','utf8'));
const tables={ISEMIRLERI:'is_Guid',URETIM_MALZEME_PLANLAMA:'upl_Guid',URETIM_ROTA_PLANLARI:'RtP_Guid',SIPARIS_ESLEME:'se_Guid',URETIM_TALEPLERI:'utl_Guid',ISEMRI_MALZEME_DURUMLARI:'ish_Guid',URETIM_OPERASYON_HAREKETLERI:'OpT_Guid',STOK_HAREKETLERI:'sth_Guid',STOKLAR:'sto_Guid',URUNLER:'uru_Guid',URUN_RECETELERI:'rec_Guid',URUN_ROTALARI:'URt_Guid'};
const guid=v=>String(v??'').toLowerCase();
async function snapshot(exclude={}){const pool=await mikroSqlSettings.open();try{const result={};for(const[table,key]of Object.entries(tables)){const all=(await pool.request().query(`SELECT * FROM dbo.[${table}] ORDER BY [${key}]`)).recordset,h=createHash('sha256');let count=0;const excluded=new Set((exclude[table]??[]).map(guid));for(const row of all){if(excluded.has(guid(row[key])))continue;h.update(JSON.stringify(row));count++;}result[table]={rows:count,hash:h.digest('hex')};}return result;}finally{await pool.close();}}
async function jobRows(job,requestId){const pool=await mikroSqlSettings.open();try{const rows={};for(const[table,column]of [['ISEMIRLERI','is_Kod'],['URETIM_MALZEME_PLANLAMA','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP_IsEmriKodu'],['ISEMRI_MALZEME_DURUMLARI','ish_isemri']])rows[table]=(await pool.request().input('job',job).query(`SELECT * FROM dbo.[${table}] WHERE [${column}]=@job`)).recordset;rows.URETIM_TALEPLERI=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id')).recordset;rows.SIPARIS_ESLEME=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id')).recordset;rows.report=(await pool.request().input('job',job).query('SELECT * FROM dbo.fn_IsEmriPlanSevkKarsilastirma(@job)')).recordset;return rows;}finally{await pool.close();}}


Object.assign(tables,{STOK_HAREKETLERI_EK:'sthek_Guid',URETIM_OPERASYON_HATALARI:'oph_Guid',URETIM_OPERASYON_GECIKMELERI:'opg_Guid',URETIM_OPERASYON_CALISANLARI:'opc_Guid',ISEMRI_STOK_TUKETIMLERI:'tkt_Guid',ISEMRI_STATUS_LISTESI:'istl_Guid'});
const mikro=new MikroApiService(),jobs=new RequestJobSqlService(mikro),closing=new PlanningJobsService(mikro,{});
const api=await mikro.status('planlama'),sql=await mikroSqlSettings.status('planlama');assert.equal(api.settings.firmCode,'SBACNC_TEST');assert.equal(sql.settings.database,'MikroDesktop_SBACNC_TEST');assert.equal(sql.settings.server,'192.168.1.184');
assert.equal((await mikro.transferSession('planlama',undefined,c=>c.read('SELECT DB_NAME() name')))[0].name,sql.settings.database);
const read=async(q,params={})=>{const p=await mikroSqlSettings.open();try{const r=p.request();for(const[k,v]of Object.entries(params))r.input(k,v);return (await r.query(q)).recordset;}finally{await p.close();}};
async function fullJob(job,requestId){const r=await jobRows(job,requestId);r.URETIM_OPERASYON_HAREKETLERI=await read('SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job',{job});r.STOK_HAREKETLERI=await read('SELECT * FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job',{job});
for(const[t,col]of [['STOK_HAREKETLERI_EK','sthek_related_uid'],['STOK_HAREKETLERI_USER','Record_uid']])r[t]=await read('SELECT e.* FROM dbo.'+t+' e JOIN dbo.STOK_HAREKETLERI h ON h.sth_Guid=e.'+col+' WHERE h.sth_isemri_gider_kodu=@job',{job});
for(const[t,col]of [['URETIM_OPERASYON_HATALARI','oph_OpTamam_uid'],['URETIM_OPERASYON_GECIKMELERI','opg_OpTamam_uid'],['URETIM_OPERASYON_CALISANLARI','opc_OpTamam_uid']])r[t]=await read('SELECT e.* FROM dbo.'+t+' e JOIN dbo.URETIM_OPERASYON_HAREKETLERI h ON h.OpT_Guid=e.'+col+' WHERE h.OpT_IsEmriKodu=@job',{job});
for(const[t,col]of [['ISEMRI_STOK_TUKETIMLERI','tkt_isemri'],['ISEMRI_STATUS_LISTESI','istl_isemrikod']])r[t]=await read('SELECT * FROM dbo.'+t+' WHERE '+col+'=@job',{job});return r;}

const before=await fullJob(manifest.job,manifest.requestId);await save('before-test-records',before);assert.equal(before.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(before.URETIM_OPERASYON_HAREKETLERI.length,0);const baseline=await snapshot(owned);await save('before-existing-records',baseline);
const native=await fullJob('001517 001','00000000-0000-0000-0000-000000000000');await save('native-production-records',native);
const context=await jobs.planChangeContext(manifest.job,'planlama');const terminal=context.operations.find(o=>o.code==='Pc');assert(terminal);const creation=JSON.parse(await readFile('.local/mikro-sql/audit/'+manifest.previewId+'-before.json','utf8'));const timing=creation.routes.find(r=>r.URt_OpKod==='Pc');const plan=await jobs.planChangePreview({job:manifest.job,quantity:2,operations:[{id:terminal.id,code:terminal.code,center:terminal.center,setupSeconds:timing.URt_SabitHazirlikSuresi,runSeconds:timing.URt_DegiskenOperasyonSuresi}],timingReviewed:true,reason:'İzole üretim fişi testi: yalnız son operasyon'},'planlama');await save('isolated-route-preview',plan);await jobs.planChangeConfirm(plan.id,'planlama');
const activation=await jobs.activatePreview(manifest.requestId,'planlama');await jobs.activateConfirm(activation.id,'planlama');
const preview=await closing.closePreview(manifest.job,2,'planlama');await save('receipt-preview',preview);assert.equal(preview.completion.delta,2);assert.equal(preview.completion.operation,'Pc');let result,error;
try{result=await closing.confirm(preview.id,'planlama');}catch(e){error=e.message;}await save('confirmation',{result,error});
const after=await fullJob(manifest.job,manifest.requestId);await save('after-test-records',after);for(const[t,key]of Object.entries(tables))owned[t]=(after[t]??[]).map(r=>r[key]);await save('owned-record-ids',owned);
const finalSnapshot=await snapshot(owned);await save('after-existing-records',finalSnapshot);assert.deepEqual(finalSnapshot,baseline,'Existing records changed');
const repeats=await fullJob(manifest.job,manifest.requestId);let retryBlocked;try{await closing.confirm(preview.id,'planlama');}catch(e){retryBlocked=e.message;}assert.deepEqual(await fullJob(manifest.job,manifest.requestId),repeats);await save('retry-check',{retryBlocked,result});
const report={job:manifest.job,product:manifest.code,quantity:2,applicationConfirmResult:result,applicationConfirmError:error,jobStatus:after.ISEMIRLERI[0].is_EmriDurumu,receiptRows:after.URETIM_OPERASYON_HAREKETLERI.length,stockRows:after.STOK_HAREKETLERI.length,materialStatus:after.ISEMRI_MALZEME_DURUMLARI,report:after.report,nativeJob:'001517 001',oldTablesUnchanged:18,retryBlocked,checkedAt:new Date().toISOString()};await save('report',report);console.log(JSON.stringify({folder,job:report.job,error,result,jobStatus:report.jobStatus,receiptRows:report.receiptRows,stockRows:report.stockRows,oldTablesUnchanged:18,retryBlocked},null,2));
