import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
const service=new RequestJobSqlService(new MikroApiService());
const job=process.env.TEST_REOPEN_JOB||'0000809 0010';
await assert.rejects(()=>service.reopenPreview(job,'arge'));
await assert.rejects(()=>service.reopenPreview('MCI0000011 0001','planlama'),/Yalnız kapalı/);
let pool=await service.pool('planlama'),before;
try{before=await service.reopenSource(pool,job)}finally{await pool.close()}
const preview=await service.reopenPreview(job,'planlama');
try{
 const result=await service.reopenConfirm(preview.id,'planlama',true);
 assert.equal(result.status,1);assert.equal(result.dryRun,true);
 pool=await service.pool('planlama');
 try{assert.equal(JSON.stringify(await service.reopenSource(pool,job)),JSON.stringify(before))}finally{await pool.close()}
 console.log('PASS: kapalı test emri transaction içinde aktifleştirildi ve geri alındı; başlık, miktarlar, malzeme, rota, operasyon fişleri ve stok hareketleri aynı kaldı. Ar-Ge ve aktif iş emri reddedildi.');
}finally{await fs.unlink('.local/mikro-sql/approvals/'+preview.id+'.json')}
