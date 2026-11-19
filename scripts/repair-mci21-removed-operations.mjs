import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {requirePendingOperation} from '../apps/api/dist/work-order-plan-change.js';
const sql=createRequire(new URL('../apps/api/package.json',import.meta.url))('mssql');
const job='MCI0000021 0001',service=new RequestJobSqlService(new MikroApiService());
const audit=JSON.parse(await readFile('.local/mikro-sql/audit/05a901d0-b852-4b38-97d3-7f132eb6975c-plan-change-before.json','utf8'));
assert.equal(audit.source.header.is_Kod,job);assert.equal(audit.plan.removed.length,2);
const pool=await service.pool('planlama'),tx=new sql.Transaction(pool);let open=false;
try{
 await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
 const rows=await service.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_SatirNo',{job});
 const removed=rows.filter(r=>audit.plan.removed.includes(r.RtP_Guid)),retained=rows.filter(r=>!audit.plan.removed.includes(r.RtP_Guid));
 assert.equal(rows.length,4);assert.equal(removed.length,2);assert.deepEqual(removed.map(r=>r.RtP_OperasyonKodu),['M','Pc']);assert(removed.every(r=>r.RtP_iptal));assert.deepEqual(retained.map(r=>r.RtP_OperasyonKodu),['HT','P']);assert(retained.every(r=>!r.RtP_iptal));
 const before=await service.planChangeSource(tx,job);
 for(const row of removed){requirePendingOperation(row);const original=audit.source.routes.find(r=>r.RtP_Guid===row.RtP_Guid);assert(original);assert.deepEqual(JSON.parse(JSON.stringify({...row,RtP_iptal:original.RtP_iptal,RtP_lastup_date:original.RtP_lastup_date})),original);
  assert.equal((await service.query(tx,'SELECT OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job AND (OpT_RotaPlan_uid=@id OR (OpT_OperasyonSafhaNo=@phase AND OpT_OperasyonKodu=@operation))',{job,id:row.RtP_Guid,phase:row.RtP_OperasyonSafhaNo,operation:row.RtP_OperasyonKodu})).length,0);
 }
 assert.equal(before.movements.length,0);assert.equal(before.receipts.length,0);
 const phaseRepairs=before.materials.filter(m=>removed.some(r=>Number(r.RtP_OperasyonSafhaNo)===Number(m.upl_safhano))).map(m=>({row:m,phase:Number(m.upl_uretim_tuket)===1?retained.at(-1).RtP_OperasyonSafhaNo:retained[0].RtP_OperasyonSafhaNo}));
 assert(phaseRepairs.every(p=>!p.row.upl_kilitli));
 const backup='.local/mikro-sql/audit/'+randomUUID()+'-mci21-removed-operations-before.json';await writeFile(backup,JSON.stringify({before,allRoutes:rows},null,2));
 for(const p of phaseRepairs)await service.query(tx,'UPDATE dbo.URETIM_MALZEME_PLANLAMA SET upl_safhano=@phase,upl_lastup_date=GETDATE() WHERE upl_Guid=@id AND upl_isemri=@job',{phase:p.phase,id:p.row.upl_Guid,job});
 for(const r of removed)await service.query(tx,'DELETE FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id AND RtP_IsEmriKodu=@job AND RtP_iptal=1',{id:r.RtP_Guid,job});
 assert.deepEqual(await service.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_SatirNo',{job}),retained);
 const after=await service.planChangeSource(tx,job);for(const p of phaseRepairs)assert.equal(after.materials.find(m=>m.upl_Guid===p.row.upl_Guid).upl_safhano,p.phase);
 assert.deepEqual({...after,allRoutes:before.allRoutes,materials:after.materials.map(m=>{const p=phaseRepairs.find(p=>p.row.upl_Guid===m.upl_Guid);return p?{...m,upl_safhano:p.row.upl_safhano,upl_lastup_date:p.row.upl_lastup_date}:m})},before);
 if(process.argv.includes('--apply')){await tx.commit();open=false;console.log('APPLIED: MCI21 now contains exactly HT and P. Backup: '+backup)}else{await tx.rollback();open=false;console.log('PASS: MCI21 repair verified and rolled back. Backup: '+backup)}
}catch(e){if(open)await tx.rollback();throw e}finally{await pool.close()}
