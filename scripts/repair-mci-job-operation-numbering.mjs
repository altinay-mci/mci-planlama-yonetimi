import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {requirePendingOperation} from '../apps/api/dist/work-order-plan-change.js';
const sql=createRequire(new URL('../apps/api/package.json',import.meta.url))('mssql'),s=new RequestJobSqlService(new MikroApiService());
const targets=[{job:'MCI0000020 0001',codes:['01','P'],quantity:70},{job:'MCI0000021 0001',codes:['HT','P'],quantity:18}];
for(const target of targets){const pool=await s.pool('planlama'),tx=new sql.Transaction(pool);let open=false;
 try{
  await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
  const before=await s.planChangeSource(tx,target.job),ordered=[...before.routes].sort((a,b)=>a.RtP_SatirNo-b.RtP_SatirNo);
  assert.equal(before.movements.length,0);assert.equal(before.operationHistory.length,0);assert.equal(before.allRoutes.length,2);assert.deepEqual(ordered.map(r=>r.RtP_OperasyonKodu),target.codes);assert(ordered.every(r=>r.RtP_PlanlananMiktar===target.quantity));ordered.forEach(requirePendingOperation);
  const already=ordered.every((r,n)=>r.RtP_SatirNo===n&&r.RtP_OperasyonSafhaNo===n+1&&r.RtP_SonrakiSafhaNo===(ordered[n+1]?n+2:0));
  if(already){await tx.rollback();open=false;console.log(target.job+': already normalized');continue}
  assert.deepEqual(ordered.map(r=>r.RtP_SatirNo),[2,3]);assert.deepEqual(ordered.map(r=>r.RtP_OperasyonSafhaNo),[3,4]);
  const phaseMap=new Map(ordered.map((r,n)=>[r.RtP_OperasyonSafhaNo,n+1]));assert(before.materials.every(m=>!m.upl_kilitli&&(m.upl_safhano===0||phaseMap.has(m.upl_safhano))));
  const backup='.local/mikro-sql/audit/'+randomUUID()+'-operation-numbering-before.json';await writeFile(backup,JSON.stringify({job:target.job,before},null,2));
  for(const [n,r] of ordered.entries())await s.query(tx,'UPDATE dbo.URETIM_ROTA_PLANLARI SET RtP_SatirNo=@line WHERE RtP_Guid=@id AND RtP_IsEmriKodu=@job',{line:1000+n,id:r.RtP_Guid,job:target.job});
  for(const [n,r] of ordered.entries())await s.query(tx,'UPDATE dbo.URETIM_ROTA_PLANLARI SET RtP_SatirNo=@line,RtP_OperasyonSafhaNo=@phase,RtP_SonrakiSafhaNo=@next,RtP_lastup_date=GETDATE() WHERE RtP_Guid=@id AND RtP_IsEmriKodu=@job',{line:n,phase:n+1,next:ordered[n+1]?n+2:0,id:r.RtP_Guid,job:target.job});
  for(const m of before.materials)if(m.upl_safhano>0)await s.query(tx,'UPDATE dbo.URETIM_MALZEME_PLANLAMA SET upl_safhano=@phase,upl_lastup_date=GETDATE() WHERE upl_Guid=@id AND upl_isemri=@job',{id:m.upl_Guid,job:target.job,phase:phaseMap.get(m.upl_safhano)});
  const after=await s.planChangeSource(tx,target.job),result=[...after.routes].sort((a,b)=>a.RtP_SatirNo-b.RtP_SatirNo);
  assert.deepEqual(result.map(r=>r.RtP_SatirNo),[0,1]);assert.deepEqual(result.map(r=>r.RtP_OperasyonSafhaNo),[1,2]);assert.deepEqual(result.map(r=>r.RtP_SonrakiSafhaNo),[2,0]);
  for(const m of after.materials){const old=before.materials.find(r=>r.upl_Guid===m.upl_Guid);assert.equal(m.upl_safhano,old.upl_safhano?phaseMap.get(old.upl_safhano):0)}
  const restoreRoute=r=>{const old=before.allRoutes.find(o=>o.RtP_Guid===r.RtP_Guid);return {...r,RtP_SatirNo:old.RtP_SatirNo,RtP_OperasyonSafhaNo:old.RtP_OperasyonSafhaNo,RtP_SonrakiSafhaNo:old.RtP_SonrakiSafhaNo,RtP_lastup_date:old.RtP_lastup_date}};
  assert.deepEqual({...after,routes:after.routes.map(restoreRoute),allRoutes:after.allRoutes.map(restoreRoute),materials:after.materials.map(m=>{const old=before.materials.find(o=>o.upl_Guid===m.upl_Guid);return {...m,upl_safhano:old.upl_safhano,upl_lastup_date:old.upl_lastup_date}})},before);
  if(process.argv.includes('--apply')){await tx.commit();open=false;console.log('APPLIED '+target.job+': dense rows/phases; quantity, codes, centers and times preserved. Backup: '+backup)}else{await tx.rollback();open=false;console.log('PASS '+target.job+': numbering repair verified and rolled back. Backup: '+backup)}
 }catch(e){if(open)await tx.rollback();throw e}finally{await pool.close()}
}
