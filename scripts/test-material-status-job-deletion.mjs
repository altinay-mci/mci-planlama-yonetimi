// Authorized deletion of this single test fixture only; never creates or repairs records.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {mikroSqlSettings} from '../apps/api/dist/mikro-sql-settings.js';
import {initialMaterialStatusesMatch} from '../apps/api/dist/initial-material-status.js';
assert(process.argv.includes('--apply'),'Explicit --apply required');
const sourceFolder='.local/sql-record-audit/committed-1795867764974';
const manifest=JSON.parse(await readFile(sourceFolder+'/manifest.json','utf8'));
assert.equal(manifest.job,'MC14976A8AC618835833A4C8');
const owned=JSON.parse(await readFile(sourceFolder+'/owned-record-ids.json','utf8'));
const creation=JSON.parse(await readFile('.local/mikro-sql/audit/'+manifest.previewId+'-before.json','utf8'));
const folder=resolve('.local/sql-record-audit','delete-test-job-'+Date.now());await mkdir(folder,{recursive:true});
const save=(name,value)=>writeFile(resolve(folder,name+'.json'),JSON.stringify(value,null,2));
const tables={ISEMIRLERI:'is_Guid',URETIM_MALZEME_PLANLAMA:'upl_Guid',URETIM_ROTA_PLANLARI:'RtP_Guid',SIPARIS_ESLEME:'se_Guid',URETIM_TALEPLERI:'utl_Guid',ISEMRI_MALZEME_DURUMLARI:'ish_Guid',URETIM_OPERASYON_HAREKETLERI:'OpT_Guid',STOK_HAREKETLERI:'sth_Guid',STOKLAR:'sto_Guid',URUNLER:'uru_Guid',URUN_RECETELERI:'rec_Guid',URUN_ROTALARI:'URt_Guid'};
const guid=v=>String(v??'').toLowerCase();
async function snapshot(exclude={}){const pool=await mikroSqlSettings.open();try{const result={};for(const[table,key]of Object.entries(tables)){const all=(await pool.request().query(`SELECT * FROM dbo.[${table}] ORDER BY [${key}]`)).recordset,h=createHash('sha256');let count=0;const excluded=new Set((exclude[table]??[]).map(guid));for(const row of all){if(excluded.has(guid(row[key])))continue;h.update(JSON.stringify(row));count++;}result[table]={rows:count,hash:h.digest('hex')};}return result;}finally{await pool.close();}}
async function jobRows(job,requestId){const pool=await mikroSqlSettings.open();try{const rows={};for(const[table,column]of [['ISEMIRLERI','is_Kod'],['URETIM_MALZEME_PLANLAMA','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP_IsEmriKodu'],['ISEMRI_MALZEME_DURUMLARI','ish_isemri']])rows[table]=(await pool.request().input('job',job).query(`SELECT * FROM dbo.[${table}] WHERE [${column}]=@job`)).recordset;rows.URETIM_TALEPLERI=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id')).recordset;rows.SIPARIS_ESLEME=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id')).recordset;rows.report=(await pool.request().input('job',job).query('SELECT * FROM dbo.fn_IsEmriPlanSevkKarsilastirma(@job)')).recordset;return rows;}finally{await pool.close();}}


const mikro=new MikroApiService(),service=new RequestJobSqlService(mikro);
const api=await mikro.status('planlama'),sql=await mikroSqlSettings.status('planlama');
assert.equal(api.settings.firmCode,'SBACNC_TEST');assert.equal(sql.settings.database,'MikroDesktop_SBACNC_TEST');assert.equal(sql.settings.server,'192.168.1.184');
const before=await jobRows(manifest.job,manifest.requestId);await save('before-test-records',before);
assert.equal(before.ISEMIRLERI.length,1);assert.equal(before.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(before.URETIM_TALEPLERI[0].utl_evrak_seri,'MCITST');assert.equal(before.URETIM_TALEPLERI[0].utl_evrak_sira,1);assert.equal(before.URETIM_TALEPLERI[0].utl_miktari,20);
for(const [table,key]of Object.entries(tables))assert.deepEqual((before[table]??[]).map(r=>guid(r[key])).sort(),(owned[table]??[]).map(guid).sort());
const baseline=await snapshot(owned);await save('before-existing-records',baseline);console.log('Baseline saved: only the isolated 20-unit test job is eligible.');
const preview=await service.deletePreview(manifest.job,'planlama');await save('preview',preview);assert.equal(preview.materials,2);assert.equal(preview.operations,3);assert.deepEqual(preview.request,{series:'MCITST',number:1});
await service.deleteConfirm(preview.id,'planlama',true);assert.deepEqual(await jobRows(manifest.job,manifest.requestId),before);assert.deepEqual(await snapshot(owned),baseline);console.log('Delete dry run rolled back: all records unchanged.');
await service.deleteConfirm(preview.id,'planlama');console.log('Committed deletion of isolated test job and its request.');
const after=await jobRows(manifest.job,manifest.requestId);await save('after-test-records',after);for(const [name,rows]of Object.entries(after))assert.equal(rows.length,0,name+' still has rows');
const pool=await mikroSqlSettings.open();const ownedRemaining={};try{for(const [table,key]of Object.entries(tables)){ownedRemaining[table]=0;for(const id of owned[table]??[]){const found=(await pool.request().input('id',id).query('SELECT ['+key+'] FROM dbo.['+table+'] WHERE ['+key+']=@id')).recordset;assert.equal(found.length,0,'Owned row remains in '+table);ownedRemaining[table]+=found.length;}}}finally{await pool.close();}
const finalSnapshot=await snapshot(owned);await save('after-existing-records',finalSnapshot);assert.deepEqual(finalSnapshot,baseline,'Old records changed: do not automatically repair.');
await assert.rejects(()=>service.deletePreview(manifest.job,'planlama'),/bulunamadı|silinmiş/);
const report={job:manifest.job,request:'MCITST 1',database:sql.settings.database,deletedCounts:Object.fromEntries(Object.keys(tables).map(t=>[t,(before[t]??[]).length])),ownedRemaining,reportRows:after.report.length,existingTablesUnchanged:12,existingHashesMatch:true,dryRunRolledBack:true,repeatDeletionRejected:true,beforeAudit:'.local/mikro-sql/audit/'+preview.id+'-delete-before.json',checkedAt:new Date().toISOString()};await save('report',report);console.log(JSON.stringify({folder,...report},null,2));
