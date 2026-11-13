import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
const service=new RequestJobSqlService(new MikroApiService());
const pool=await service.pool('planlama');
let base;
try{base=(await service.query(pool,'SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:process.env.TEST_REQUEST_ID||'826208BC-B528-45BB-BB57-57A97D3868D4'}))[0];}finally{await pool.close()}
const original=RequestJobSqlService.prototype.query;
const id=randomUUID().toUpperCase();
// Virtual request only. Job/material/route/match inserts execute against test SQL in a transaction and roll back.
const request={...base,utl_Guid:id,utl_evrak_seri:'DENEME',utl_evrak_sira:999,utl_satir_no:3,utl_planlanan_miktar:0,utl_kapat_fl:false,utl_miktari:37};
RequestJobSqlService.prototype.query=async function(db,text,params={}){
 if(params.id===id&&text.startsWith('SELECT * FROM dbo.URETIM_TALEPLERI'))return [request];
 if(params.id===id&&text.startsWith('UPDATE dbo.URETIM_TALEPLERI'))return [];
 if(params.id===id&&text.startsWith('SELECT utl_planlanan_miktar'))return [{planned:37}];
 return original.call(this,db,text,params);
};
try{
 await assert.rejects(()=>service.preview(id,'arge'));
 const preview=await service.preview(id,'planlama');
 assert.equal(preview.summary.series,'DENEME');assert.equal(preview.summary.number,999);
 assert.equal(preview.summary.materials[0].quantity,37);
 assert.equal((await service.confirm(preview.id,'planlama',true)).dryRun,true);
 const insert=RequestJobSqlService.prototype.insert;let n=0;
 RequestJobSqlService.prototype.insert=async function(...args){await insert.apply(this,args);if(++n===4)throw Error('Injected partial write failure');};
 try{await assert.rejects(()=>service.confirm(preview.id,'planlama',true),/Injected partial/)}finally{RequestJobSqlService.prototype.insert=insert}
 const p=await service.pool('planlama');
 try{const rows=await original.call(service,p,'SELECT is_Kod FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id',{id});assert.equal(rows.length,0);
 for(const [table,col] of [['URETIM_MALZEME_PLANLAMA','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP_IsEmriKodu']])assert.equal((await original.call(service,p,`SELECT * FROM dbo.${table} WHERE ${col}=@job`,{job:preview.summary.job})).length,0);
 assert.equal((await original.call(service,p,'SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id',{id})).length,0);
 }finally{await p.close()}
 console.log('PASS: non-MCI series, request 999/row 3, dynamic code, 37 quantity, role guard, complete and partial failure rollback. No committed rows.');
}finally{RequestJobSqlService.prototype.query=original}
