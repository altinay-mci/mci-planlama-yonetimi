import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {manualStockCardInput,createManualStockCard} from '../apps/api/dist/manual-stock-card.js';
import {ProductionCard} from '../apps/api/dist/production.entities.js';
import {ProductEntity} from '../apps/api/dist/entities.js';
import {ProductionExternalStock} from '../apps/api/dist/production-external-stock.entity.js';
import data from '../apps/api/dist/database.js';
const base={requestId:randomUUID(),stage:'semi',code:'TEST',nameTr:'Test yarı mamul',material:'HSS',unit:'ADET'};
for(const patch of [{stage:'finished'},{stage:'raw'},{code:''},{code:'X'.repeat(26)},{nameTr:'X'.repeat(128)},{material:'OTHER'},{unit:'KG'},{extra:true}])assert(!manualStockCardInput.safeParse({...base,...patch}).success);
const records=new Map();let duplicate=null;
const m={findOneBy:async(_t,{id})=>records.get(id),existsBy:async(t)=>t===duplicate,create:(_t,v)=>v,save:async v=>records.set(v.id,v)};
await assert.rejects(()=>createManualStockCard(m,base,'arge'),/Planlama/);
for(const type of [ProductEntity,ProductionCard,ProductionExternalStock]){duplicate=type;await assert.rejects(()=>createManualStockCard(m,base,'planlama'),/kullanılıyor/)}duplicate=null;
const a=await createManualStockCard(m,base,'planlama');assert.equal(a.stage,'semi');assert.equal(a.revision,1);assert.equal(a.active,true);assert.equal((await createManualStockCard(m,base,'planlama')).id,a.id);assert.equal(records.size,1);await assert.rejects(()=>createManualStockCard(m,{...base,nameTr:'Farklı'},'planlama'),/anahtarı/);
// Real SQL transaction: verify persistence, collation duplicates and rollback isolation.
await data.initialize();const ids=[];const rollback=new Error('rollback-owned-stock-card-test');
try{await assert.rejects(()=>data.transaction(async manager=>{
 await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;IF @r<0 THROW 51000,'Test lock unavailable',1;");
 for(const stage of ['semi','blank']){const input={...base,requestId:randomUUID(),code:'TST-'+randomUUID().slice(0,12),stage};ids.push(input.requestId);const created=await createManualStockCard(manager,input,'planlama');const saved=await manager.findOneByOrFail(ProductionCard,{id:created.id});assert.equal(saved.stage,stage);assert.equal(saved.code,input.code);assert.equal(saved.unit,'ADET');assert.equal(JSON.parse(saved.dataJson).source,'manual-stock-card');await assert.rejects(()=>createManualStockCard(manager,{...input,requestId:randomUUID(),code:input.code.toLowerCase()},'planlama'),/kullanılıyor/);}
 throw rollback;
}),e=>e===rollback);for(const id of ids)assert.equal(await data.manager.existsBy(ProductionCard,{id}),false);
 console.log('PASS: schema, role, cross-library code collisions, retry idempotency, real semi/blank SQL persistence and rollback. No retained test cards or Mikro calls.');
}finally{await data.destroy()}
