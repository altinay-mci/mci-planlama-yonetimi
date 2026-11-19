import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DataSource} from '../apps/api/node_modules/typeorm/index.mjs';
import {databaseOptions} from '../apps/api/dist/database.js';
import {ProductionService} from '../apps/api/dist/production.service.js';
import {ProductionReference} from '../apps/api/dist/production.entities.js';
import {referenceInput,operationDetailInput} from '../apps/api/dist/production-reference-input.js';
const data=new DataSource(databaseOptions);await data.initialize();const rollback=new Error('ROLLBACK_TEST');const prefix='Q'+randomUUID().replaceAll('-','').slice(0,1);let count=0;
try{
 const before=await data.manager.count(ProductionReference);
 await assert.rejects(data.transaction(async manager=>{
  const service=new ProductionService({manager,transaction:fn=>fn(manager)});
  const add=(kind,suffix,extra={})=>service.addReference(referenceInput.parse({kind,code:prefix+suffix,name:'Test',...extra}),'planlama');
  await assert.rejects(()=>service.addReference(referenceInput.parse({kind:'machine',code:prefix,name:'Test'}),'arge'),/Planlama/);
  await add('machinegroup','MG');await add('machine','M',{groups:[prefix+'MG']});await add('group','G');
  await add('center','C',{groups:[prefix+'G'],machineCode:prefix+'M'});
  await add('operation','O');
  await assert.rejects(()=>add('machine','M'),/zaten/);
  await assert.rejects(()=>add('center','BAD',{groups:['ZZZZ']}),/grup bulunamadı/);
  const input=operationDetailInput.parse({operationCode:prefix+'O',label:'İlk detay',workCenterType:'center',workCenterCode:prefix+'C',setupSeconds:60,runSeconds:10});
  const refs=await service.addOperationDetail(input,'planlama');
  assert.equal(refs.operations.find(o=>o.code===prefix+'O').details[0].runSeconds,10);
  assert.equal(refs.workCenters.find(o=>o.code===prefix+'C').machineCode,prefix+'M');
  await assert.rejects(()=>service.addOperationDetail(input,'planlama'),/zaten/);
  assert(!operationDetailInput.safeParse({...input,runSeconds:-1}).success);
  assert(!referenceInput.safeParse({kind:'machine',code:'x',name:'x',groups:Array(6).fill('G')}).success);
  count=await manager.count(ProductionReference);assert.equal(count,before+5);throw rollback;
 }),e=>e===rollback);
 assert.equal(await data.manager.count(ProductionReference),before);
 console.log('PASS: Planlama yetkisi, benzersiz kod, grup/makine bağlantıları, operasyon detayı ve miktar sınırları; gerçek SQL işlemleri geri alındı.');
}finally{await data.destroy()}
