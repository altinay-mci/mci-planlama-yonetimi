import assert from 'node:assert/strict';
import {DataSource} from '../apps/api/node_modules/typeorm/index.mjs';
import {databaseOptions} from '../apps/api/dist/database.js';
import {ProductionReferenceSync,referenceRow} from '../apps/api/dist/production-reference-sync.js';
import {ProductionReference} from '../apps/api/dist/production.entities.js';
assert.equal(referenceRow('machine','M','Machine',{groups:['G']}).mak_grup_kod,'G');
assert.equal(referenceRow('center','C','Center',{groups:['A','B'],machineCode:'M'}).IsM_GrupKodu2,'B');
const d=new DataSource(databaseOptions);await d.initialize();
const refs=await d.manager.find(ProductionReference,{where:{active:true}});const ref=refs.find(r=>r.kind==='operation'&&JSON.parse(r.dataJson).localOnly);assert(ref);
let calls=0,inserted=false;const remote=[];
const fake={transferSession:async(role,rev,fn)=>{assert.equal(role,'planlama');return fn({read:async sql=>sql.includes('URETIM_OPERASYONLARI')?remote:[],call:async(method,payload)=>{calls++;assert.equal(method,'KayitKaydetV2');assert.equal(payload.Tablo[0].No,'134');remote.push({...payload.Kayit[0],Op_Guid:ref.id.toUpperCase()});inserted=true;throw Error('TIMEOUT_AFTER_WRITE')}})}};
const rollback=new Error('ROLLBACK');
try{await assert.rejects(d.transaction(async manager=>{
 const svc=new ProductionReferenceSync({manager,transaction:fn=>fn(manager)},fake);
 await svc.sync('operation',ref.code,undefined,'planlama');assert(inserted);assert.equal(calls,1);
 await svc.sync('operation',ref.code,undefined,'planlama');assert.equal(calls,1);
 remote[0].Op_Aciklama='DIFFERENT';await assert.rejects(()=>svc.sync('operation',ref.code,undefined,'planlama'),/farklı/);assert.equal(calls,1);
 throw rollback;
}),e=>e===rollback);console.log('PASS: fixed mappings, timeout after successful insert readback, retry without duplicate, conflicting record preserved; local SQL changes rolled back, Mikro client mocked.');}finally{await d.destroy()}
