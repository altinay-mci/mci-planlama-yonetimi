import assert from 'node:assert/strict';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
const s=new RequestJobSqlService(new MikroApiService()),id='8A6208BC-B528-45BB-BB57-57A97D3868D4';
await assert.rejects(()=>s.activatePreview(id,'arge'));
const p=await s.activatePreview(id,'planlama');assert.equal(p.summary.quantity,50);
await assert.rejects(()=>s.confirm(p.id,'planlama',true));
const result=await s.activateConfirm(p.id,'planlama',true);assert.equal(result.status,1);assert.equal(result.dryRun,true);
const original=RequestJobSqlService.prototype.query;
RequestJobSqlService.prototype.query=async function(db,text,...args){const r=await original.call(this,db,text,...args);if(text.startsWith('UPDATE dbo.ISEMIRLERI SET is_EmriDurumu=1'))throw Error('Injected activation failure');return r;};
try{await assert.rejects(()=>s.activateConfirm(p.id,'planlama',true),/Injected activation failure/);}finally{RequestJobSqlService.prototype.query=original;}
const pool=await s.pool('planlama');try{const rows=await s.query(pool,"SELECT is_EmriDurumu status,is_Emri_AktiflesmeTarihi activatedAt FROM dbo.ISEMIRLERI WHERE is_Kod=N'MCI0000002 0001'");assert.equal(rows[0].status,0);assert.equal(rows[0].activatedAt.getUTCFullYear(),1899);}finally{await pool.close()}
console.log('PASS: activation preview, role/ticket checks, dry-run and failed update rollback; job remains planned.');
