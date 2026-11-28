// Authorized decrease of the same isolated test fixture; refuses any starting quantity other than 50.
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
const folder=resolve('.local/sql-record-audit','quantity-change-'+Date.now());await mkdir(folder,{recursive:true});
const save=(name,value)=>writeFile(resolve(folder,name+'.json'),JSON.stringify(value,null,2));
const tables={ISEMIRLERI:'is_Guid',URETIM_MALZEME_PLANLAMA:'upl_Guid',URETIM_ROTA_PLANLARI:'RtP_Guid',SIPARIS_ESLEME:'se_Guid',URETIM_TALEPLERI:'utl_Guid',ISEMRI_MALZEME_DURUMLARI:'ish_Guid',URETIM_OPERASYON_HAREKETLERI:'OpT_Guid',STOK_HAREKETLERI:'sth_Guid',STOKLAR:'sto_Guid',URUNLER:'uru_Guid',URUN_RECETELERI:'rec_Guid',URUN_ROTALARI:'URt_Guid'};
const guid=v=>String(v??'').toLowerCase();
async function snapshot(exclude={}){const pool=await mikroSqlSettings.open();try{const result={};for(const[table,key]of Object.entries(tables)){const all=(await pool.request().query(`SELECT * FROM dbo.[${table}] ORDER BY [${key}]`)).recordset,h=createHash('sha256');let count=0;const excluded=new Set((exclude[table]??[]).map(guid));for(const row of all){if(excluded.has(guid(row[key])))continue;h.update(JSON.stringify(row));count++;}result[table]={rows:count,hash:h.digest('hex')};}return result;}finally{await pool.close();}}
async function jobRows(job,requestId){const pool=await mikroSqlSettings.open();try{const rows={};for(const[table,column]of [['ISEMIRLERI','is_Kod'],['URETIM_MALZEME_PLANLAMA','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP_IsEmriKodu'],['ISEMRI_MALZEME_DURUMLARI','ish_isemri']])rows[table]=(await pool.request().input('job',job).query(`SELECT * FROM dbo.[${table}] WHERE [${column}]=@job`)).recordset;rows.URETIM_TALEPLERI=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id')).recordset;rows.SIPARIS_ESLEME=(await pool.request().input('id',requestId).query('SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id')).recordset;rows.report=(await pool.request().input('job',job).query('SELECT * FROM dbo.fn_IsEmriPlanSevkKarsilastirma(@job)')).recordset;return rows;}finally{await pool.close();}}

const mikro=new MikroApiService(),service=new RequestJobSqlService(mikro);
const api=await mikro.status('planlama'),sql=await mikroSqlSettings.status('planlama');
assert.equal(api.settings.firmCode,'SBACNC_TEST');assert.equal(sql.settings.database,'MikroDesktop_SBACNC_TEST');assert.equal(sql.settings.server,'192.168.1.184');
const before=await jobRows(manifest.job,manifest.requestId);await save('before-test-records',before);
assert.equal(before.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(before.URETIM_TALEPLERI[0].utl_evrak_seri,'MCITST');assert.equal(before.URETIM_TALEPLERI[0].utl_evrak_sira,1);assert.equal(before.URETIM_TALEPLERI[0].utl_miktari,50);
for(const [table,key]of Object.entries(tables))assert.deepEqual((before[table]??[]).map(r=>guid(r[key])).sort(),(owned[table]??[]).map(guid).sort());
const baseline=await snapshot(owned);await save('before-existing-records',baseline);console.log('Baseline saved; 12 existing tables.');
const context=await service.planChangeContext(manifest.job,'planlama');assert.equal(context.quantity,50);assert.equal(context.quantityLocked,false);
const operations=context.operations.map(o=>{assert.equal(o.frozen,false);const r=creation.routes.find(r=>r.URt_OpKod===o.code);assert(r);const stored=before.URETIM_ROTA_PLANLARI.find(r=>guid(r.RtP_Guid)===guid(o.id));assert.equal(Number(stored.RtP_PlanlananSetupSuresi)+Number(stored.RtP_PlanlananSure),r.URt_SabitHazirlikSuresi+r.URt_DegiskenOperasyonSuresi*50);return {id:o.id,code:o.code,center:o.center,setupSeconds:r.URt_SabitHazirlikSuresi,runSeconds:r.URt_DegiskenOperasyonSuresi};});
const input={job:manifest.job,quantity:20,operations,timingReviewed:true,reason:'Deneme iş emri miktarı 50 → 20; malzeme durum ve Mikro rapor kontrolü'};
const preview=await service.planChangePreview(input,'planlama');await save('preview',preview);
await service.planChangeConfirm(preview.id,'planlama',true);assert.deepEqual(await jobRows(manifest.job,manifest.requestId),before);assert.deepEqual(await snapshot(owned),baseline);console.log('Dry run rolled back; all records unchanged.');
await service.planChangeConfirm(preview.id,'planlama');console.log('Committed test job quantity 20.');
const after=await jobRows(manifest.job,manifest.requestId);await save('after-test-records',after);
assert.equal(after.ISEMIRLERI[0].is_EmriDurumu,0);assert.equal(after.URETIM_TALEPLERI[0].utl_miktari,20);assert.equal(after.URETIM_TALEPLERI[0].utl_planlanan_miktar,20);assert.equal(after.SIPARIS_ESLEME[0].se_eslesen_miktar,20);
for(const [table,key]of Object.entries(tables))assert.deepEqual((after[table]??[]).map(r=>guid(r[key])).sort(),(owned[table]??[]).map(guid).sort());
assert(initialMaterialStatusesMatch(after.URETIM_MALZEME_PLANLAMA,manifest.job,after.ISEMRI_MALZEME_DURUMLARI));
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,String(a)+' != '+b);
for(const m of after.URETIM_MALZEME_PLANLAMA){const old=before.URETIM_MALZEME_PLANLAMA.find(r=>r.upl_Guid===m.upl_Guid);close(m.upl_miktar,old.upl_miktar*20/50);}
for(const row of after.ISEMRI_MALZEME_DURUMLARI){const old=before.ISEMRI_MALZEME_DURUMLARI.find(r=>r.ish_Guid===row.ish_Guid);for(const [key,value]of Object.entries(old)){if(['ish_lastup_date','ish_planuretim','ish_plan_sevkmiktar'].includes(key))continue;assert.deepEqual(row[key],value,key+' changed');}}
assert.equal(after.report.length,2);for(const r of after.report){const old=before.report.find(o=>o.msg_S_0078===r.msg_S_0078);for(const key of ['msg_S_0127','msg_S_0129','msg_S_0130','msg_S_0132'])close(r[key],old[key]*20/50);assert.equal(r.msg_S_0128,0);assert.equal(r.msg_S_0131,0);}
for(const r of after.URETIM_ROTA_PLANLARI){const o=operations.find(o=>guid(o.id)===guid(r.RtP_Guid));assert(o);assert.equal(r.RtP_PlanlananMiktar,20);assert.equal(r.RtP_TamamlananMiktar,0);assert.equal(r.RtP_OperasyonKodu,o.code);assert.equal(r.RtP_PlanlananIsMerkezi,o.center);close(r.RtP_PlanlananSetupSuresi,o.setupSeconds);close(r.RtP_PlanlananSure,o.runSeconds*20);}
const finalSnapshot=await snapshot(owned);await save('after-existing-records',finalSnapshot);assert.deepEqual(finalSnapshot,baseline,'Existing records changed; no automatic repairs');
const report={job:manifest.job,database:sql.settings.database,oldQuantity:50,newQuantity:20,materials:after.URETIM_MALZEME_PLANLAMA.map(r=>({code:r.upl_kodu,quantity:r.upl_miktar})),statusRows:after.ISEMRI_MALZEME_DURUMLARI.length,mikroReport:after.report,existingTablesUnchanged:12,ownedGuidsPreserved:true,dryRunRolledBack:true,status:'planned',checkedAt:new Date().toISOString()};await save('report',report);console.log(JSON.stringify({folder,...report},null,2));
