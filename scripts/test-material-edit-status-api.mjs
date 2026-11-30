// Authorized isolated material API test. Existing business rows are never deliberately updated.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {WorkOrderEditsService} from '../apps/api/dist/work-order-edits.service.js';
import {ReceiptSqlService} from '../apps/api/dist/receipt-sql.service.js';
import {mikroSqlSettings} from '../apps/api/dist/mikro-sql-settings.js';
import {initialMaterialStatuses,initialMaterialStatusesMatch} from '../apps/api/dist/initial-material-status.js';
assert(process.argv.includes('--apply'),'Explicit --apply required');
const fixture=JSON.parse(await readFile('.local/sql-record-audit/material-edit-fixture.json','utf8'));
const manifest=JSON.parse(await readFile(fixture.folder+'/manifest.json','utf8'));
assert.equal(manifest.job,'MC51B309704B33CFA9AC4288');assert.equal(manifest.code,'180748333180105');assert.equal(manifest.quantity,3);
const owned=JSON.parse(await readFile(fixture.folder+'/owned-record-ids.json','utf8'));
const folder=resolve('.local/api-record-audit','material-edit-'+Date.now());await mkdir(folder,{recursive:true});
const save=(n,v)=>writeFile(resolve(folder,n+'.json'),JSON.stringify(v,null,2));
const tables={ISEMIRLERI:'is_Guid',URETIM_MALZEME_PLANLAMA:'upl_Guid',URETIM_ROTA_PLANLARI:'RtP_Guid',SIPARIS_ESLEME:'se_Guid',URETIM_TALEPLERI:'utl_Guid',ISEMRI_MALZEME_DURUMLARI:'ish_Guid',URETIM_OPERASYON_HAREKETLERI:'OpT_Guid',STOK_HAREKETLERI:'sth_Guid',STOKLAR:'sto_Guid',URUNLER:'uru_Guid',URUN_RECETELERI:'rec_Guid',URUN_ROTALARI:'URt_Guid'};
const guid=v=>String(v??'').toLowerCase();
async function snapshot(exclude={}){const pool=await mikroSqlSettings.open();try{const result={};for(const[table,key]of Object.entries(tables)){const all=(await pool.request().query(`SELECT * FROM dbo.[${table}] ORDER BY [${key}]`)).recordset,h=createHash('sha256');let count=0;const excluded=new Set((exclude[table]??[]).map(guid));for(const row of all){if(excluded.has(guid(row[key])))continue;h.update(JSON.stringify(row));count++;}result[table]={rows:count,hash:h.digest('hex')};}return result;}finally{await pool.close();}}
async function jobRows(job,requestId){const pool=await mikroSqlSettings.open();try{const rows={};for(const[table,column]of [['ISEMIRLERI','is_Kod'],['URETIM_MALZEME_PLANLAMA','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP_IsEmriKodu'],['ISEMRI_MALZEME_DURUMLARI','ish_isemri']])rows[table]=(await pool.request().input('job',job).query(`SELECT * FROM dbo.[${table}] WHERE [${column}]=@job`)).recordset;rows.URETIM_TALEPLERI=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id')).recordset;rows.SIPARIS_ESLEME=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id')).recordset;rows.report=(await pool.request().input('job',job).query('SELECT * FROM dbo.fn_IsEmriPlanSevkKarsilastirma(@job)')).recordset;return rows;}finally{await pool.close();}}


const mikro=new MikroApiService(),service=new WorkOrderEditsService(mikro,new ReceiptSqlService(mikro));
// Keep this test's application tickets separate from real operators' pending edits.
service.file=resolve(folder,'edit-tickets.json');
const api=await mikro.status('planlama'),sql=await mikroSqlSettings.status('planlama');assert.equal(api.settings.firmCode,'SBACNC_TEST');assert.equal(sql.settings.database,'MikroDesktop_SBACNC_TEST');assert.equal(sql.settings.server,'192.168.1.184');assert.equal((await mikro.transferSession('planlama',undefined,c=>c.read('SELECT DB_NAME() name')))[0].name,sql.settings.database);
const before=await jobRows(manifest.job,manifest.requestId);await save('before-test-records',before);assert.equal(before.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(before.URETIM_TALEPLERI[0].utl_miktari,3);assert(initialMaterialStatusesMatch(before.URETIM_MALZEME_PLANLAMA,manifest.job,before.ISEMRI_MALZEME_DURUMLARI));
const material=before.URETIM_MALZEME_PLANLAMA.find(r=>r.upl_uretim_tuket===0);assert.equal(material.upl_kodu,'7480-33180105');assert.equal(material.upl_miktar,3);
const baseline=await snapshot(owned);await save('before-existing-records',baseline);
const observations=[];let failure;
try{
for(const c of [{name:'increase',code:'7480-33180105',quantity:4},{name:'decrease',code:'7480-33180105',quantity:2},{name:'change-code',code:'7480-33180106',quantity:2},{name:'restore',code:'7480-33180105',quantity:3}]){
 const input={kind:'material',id:material.upl_Guid,job:manifest.job,code:c.code,quantity:c.quantity,reason:'İzole API malzeme durum testi: '+c.name};
 const p=await service.preview(input,'planlama');await save(c.name+'-preview',p);
 const result=await service.confirm(p.token,'planlama');const after=await jobRows(manifest.job,manifest.requestId);await save(c.name+'-after',after);
 const actual=after.URETIM_MALZEME_PLANLAMA.find(r=>r.upl_Guid===material.upl_Guid);assert.equal(actual.upl_kodu,c.code);assert.equal(actual.upl_miktar,c.quantity);assert.equal(actual.upl_sarfmiktari,c.quantity);
 assert.equal(after.URETIM_TALEPLERI[0].utl_miktari,3);assert.equal(after.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(after.URETIM_MALZEME_PLANLAMA.find(r=>r.upl_uretim_tuket===1).upl_miktar,3);
 const repeat=await service.confirm(p.token,'planlama');assert.deepEqual(repeat,result);assert.deepEqual(await jobRows(manifest.job,manifest.requestId),after);
 const row={name:c.name,code:c.code,quantity:c.quantity,applicationReportedSuccess:true,statusPlanMatches:initialMaterialStatusesMatch(after.URETIM_MALZEME_PLANLAMA,manifest.job,after.ISEMRI_MALZEME_DURUMLARI),expectedStatuses:initialMaterialStatuses(after.URETIM_MALZEME_PLANLAMA,manifest.job).map(r=>({code:r.ish_stokhizm_gid_kod,planProduction:r.ish_planuretim,planIssue:r.ish_plan_sevkmiktar})),actualStatuses:after.ISEMRI_MALZEME_DURUMLARI.map(r=>({code:r.ish_stokhizm_gid_kod,planProduction:r.ish_planuretim,planIssue:r.ish_plan_sevkmiktar})),mikroReport:after.report,repeatUnchanged:true};observations.push(row);await save('observations',observations);console.log(JSON.stringify({case:row.name,applicationReportedSuccess:true,statusPlanMatches:row.statusPlanMatches,actualStatuses:row.actualStatuses}));
}
}catch(e){failure=e.message;await save('failure',{message:failure,records:await jobRows(manifest.job,manifest.requestId)});}
const after=await jobRows(manifest.job,manifest.requestId);await save('after-test-records',after);
const afterOwned={...owned,ISEMRI_MALZEME_DURUMLARI:[...new Set([...(owned.ISEMRI_MALZEME_DURUMLARI??[]),...after.ISEMRI_MALZEME_DURUMLARI.map(r=>r.ish_Guid)])]};
const finalSnapshot=await snapshot(afterOwned);await save('after-existing-records',finalSnapshot);assert.deepEqual(finalSnapshot,baseline,'Existing rows changed; inspect without automatic repair.');
const report={job:manifest.job,request:'MCITST '+manifest.requestNumber,database:sql.settings.database,observations,failure,existingTablesUnchanged:12,restoredOriginalMaterial:after.URETIM_MALZEME_PLANLAMA.some(r=>r.upl_Guid===material.upl_Guid&&r.upl_kodu==='7480-33180105'&&r.upl_miktar===3),finalStatusMatches:initialMaterialStatusesMatch(after.URETIM_MALZEME_PLANLAMA,manifest.job,after.ISEMRI_MALZEME_DURUMLARI),checkedAt:new Date().toISOString()};await save('report',report);console.log(JSON.stringify({folder,job:report.job,cases:observations.length,failure,existingTablesUnchanged:12,restoredOriginalMaterial:report.restoredOriginalMaterial,finalStatusMatches:report.finalStatusMatches},null,2));if(failure)throw Error(failure);
