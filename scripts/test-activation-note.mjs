import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {unlink} from 'node:fs/promises';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
const sql=createRequire(new URL('../apps/api/dist/request-job-sql.service.js',import.meta.url))('mssql');
const Tx=sql.Transaction,Request=sql.Request;
let rolledBack=false;
sql.Transaction=class{async begin(){} async rollback(){rolledBack=true} async commit(){throw Error('No real commit in this test')}};
sql.Request=class{async query(){return {recordset:[]}}};
try{
 for(const note of ['Kontrol sonrası sevk',undefined,'']){
  const service=new RequestJobSqlService({status:async()=>({})});
  const source={header:{is_EmriDurumu:0,is_Aciklama:'Eski not',is_OnaylayanKulNo:1,is_Emri_AktiflesmeTarihi:new Date('1899-12-31'),is_lastup_date:new Date('2026-11-12'),is_lastup_user:1,other:'korunur'},materials:[{qty:10}],routes:[{RtP_OperasyonKodu:'FG'}]};
  service.pool=async()=>({close:async()=>{}});service.identify=async()=>{service.profile.job='TEST';service.profile.request='REQUEST'};service.activationSource=async()=>structuredClone(source);
  let after;
  service.query=async(db,text,params)=>{
   if(text.includes('WITH(UPDLOCK'))return [{status:0}];
   if(text.startsWith('UPDATE dbo.ISEMIRLERI')){assert.equal(params.note,note??source.header.is_Aciklama);after={...source.header,is_EmriDurumu:1,is_Aciklama:params.note,is_Emri_AktiflesmeTarihi:new Date('2026-11-13'),is_lastup_date:new Date('2026-11-13')};return []}
   if(text.includes('SELECT * FROM dbo.ISEMIRLERI'))return [after];
   if(text.includes('URETIM_MALZEME_PLANLAMA'))return source.materials;
   if(text.includes('URETIM_ROTA_PLANLARI'))return source.routes;
   throw Error(text);
  };
  const ticket={id:randomUUID(),planningNote:note,expires:Date.now()+60000,fingerprint:createHash('sha256').update(JSON.stringify(source)).digest('hex')};
  try{const r=await service.activationConfirm(ticket,'planlama',true);assert.equal(r.dryRun,true);assert(rolledBack)}finally{await unlink('.local/mikro-sql/audit/'+ticket.id+'-activate-before.json').catch(()=>{})}
 }
 await assert.rejects(new RequestJobSqlService({status:async()=>({})}).activatePreview('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','planlama','X'.repeat(41)),/40 karakter/);
 console.log('PASS: aktifleştirmede not kaydı, mevcut notun korunması, not temizleme, 40 karakter sınırı ve reçete/rota korunması; yalnız taklit SQL bağlantısı kullanıldı.');
}finally{sql.Transaction=Tx;sql.Request=Request}
