import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {PlanningJobsService} from '../apps/api/dist/planning-jobs.service.js';
import {mikroSqlSettings} from '../apps/api/dist/mikro-sql-settings.js';
assert(process.argv.includes('--apply'));
const fixture=JSON.parse(await readFile('.local/sql-record-audit/receipt-fixture.json','utf8'));
const manifest=JSON.parse(await readFile(fixture.folder+'/manifest.json','utf8'));
assert.equal(manifest.job,'MCA845F94E1E61BB9ED45C08');assert.equal(manifest.code,'180748333180105');assert.equal(manifest.quantity,3);
const folder=resolve('.local/sql-record-audit/production-receipt-1795868864493');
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

const before=JSON.parse(await readFile(folder+'/before-test-records.json','utf8'));const native=JSON.parse(await readFile(folder+'/native-comparison-records.json','utf8'));const after=await fullJob(manifest.job,manifest.requestId);await save('after-test-records',after);
for(const[t,key]of Object.entries(tables))owned[t]=(after[t]??[]).map(r=>r[key]);await save('owned-record-ids',owned);const baseline=JSON.parse(await readFile(folder+'/before-existing-records.json','utf8'));const finalSnapshot=await snapshot(owned);await save('after-existing-records',finalSnapshot);assert.deepEqual(finalSnapshot,baseline);
let blocked;try{await closing.closePreview(manifest.job,3,'planlama');}catch(e){blocked=e.message;}assert.match(blocked,/stok girişi farklı/);
const columns=JSON.parse(await readFile('.local/sql-record-audit/receipt-inspection/columns.json','utf8'));const comparison={};for(const t of ['URETIM_OPERASYON_HAREKETLERI','STOK_HAREKETLERI','STOK_HAREKETLERI_EK','ISEMRI_MALZEME_DURUMLARI','URETIM_OPERASYON_CALISANLARI','URETIM_OPERASYON_HATALARI','URETIM_OPERASYON_GECIKMELERI','ISEMRI_STOK_TUKETIMLERI']){const fields=columns.filter(c=>c.tableName===t).map(c=>c.columnName);comparison[t]={schemaColumns:fields.length,newRows:after[t].length,nativeRows:native[t].length,missingFields:fields.filter(k=>after[t].length&&!Object.hasOwn(after[t][0],k)),differences:fields.map(field=>({field,newValues:[...new Set(after[t].map(r=>JSON.stringify(r[field])))],nativeValues:[...new Set(native[t].map(r=>JSON.stringify(r[field])))]})).filter(f=>JSON.stringify(f.newValues)!==JSON.stringify(f.nativeValues))};}await save('field-comparison',comparison);
const report={job:manifest.job,product:manifest.code,quantity:3,apiCall:'single M operation',actualOperationRows:after.URETIM_OPERASYON_HAREKETLERI.map(r=>({op:r.OpT_OperasyonKodu,qty:r.OpT_TamamlananMiktar})),stockRows:after.STOK_HAREKETLERI.length,stockExtraRows:after.STOK_HAREKETLERI_EK.length,closePreviewBlocked:blocked,nativeJob:'0000368 0004',existingTablesUnchanged:18,counts:Object.fromEntries(Object.entries(after).map(([t,rs])=>[t,rs.length]))};await save('report',report);console.log(JSON.stringify(report,null,2));
