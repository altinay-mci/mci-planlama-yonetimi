import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {DataSource} from '../apps/api/node_modules/typeorm/index.mjs';
import {databaseOptions} from '../apps/api/dist/database.js';
import {productionLibrary} from '../apps/api/dist/production-library.js';
import {ProductionService} from '../apps/api/dist/production.service.js';
import {ProductionRoutes} from '../apps/api/dist/production-routes.js';
import {ProductionCard,ProductionRecipe,ProductionRoute,ProductionLink,ProductionReference} from '../apps/api/dist/production.entities.js';
import {importedRouteEdit} from '../apps/api/dist/imported-route-edit.js';
import {reconcileRows} from '../apps/api/dist/mikro-transfer.model.js';
const source=[{URt_SatirNo:0,URt_OpKod:'A',URt_Guid:randomUUID(),untouched:'keep'},{URt_SatirNo:1,URt_OpKod:'B',URt_Guid:randomUUID()}];
const step=code=>({operationCode:code,description:code,workCenterType:'center',workCenterCode:'C',setupSeconds:60,runSeconds:10});
let edit=importedRouteEdit('TARGET',source,[step('A'),step('B')],[step('C'),step('B')],{});
assert.deepEqual(Object.keys(edit.routePatchRows[0]).sort(),['URt_RotaUrunKodu','URt_SatirNo','URt_cinsi','URt_OpKod','URt_Aciklama','URt_RotaIsMerkeziveSureTespitTipi','URt_UretimMiktari','URt_SabitOperasyonSuresi','URt_OperasyonSureCarpani','URt_SabitHazirlikSuresi','URt_DegiskenOperasyonSuresi'].sort());
edit=importedRouteEdit('TARGET',source,[step('C'),step('B')],[step('D'),step('B')],edit);
assert.equal(edit.routePatchRows[0].URt_OpKod,'D');
edit=importedRouteEdit('TARGET',source,[step('D'),step('B')],[step('A'),step('B')],edit);assert.equal(edit.routePatchRows[0].URt_OpKod,'A');
const structural=importedRouteEdit('TARGET',source,[],[step('C'),step('B'),step('A')],{});
assert.deepEqual(structural.routeReplacementRows.map(r=>r.URt_BagliRotaID),[2,3,0]);
assert(structural.routeReplacementRows.every(r=>r.URt_RotaUrunKodu==='TARGET'));
assert.deepEqual(reconcileRows({kind:'route',rows:structural.routeReplacementRows},source).map(r=>r.type),['1','1','0']);
assert.equal(reconcileRows({kind:'route',rows:structural.routeReplacementRows.slice(0,1)},source).at(-1).type,'2');
assert.equal(source[0].URt_OpKod,'A');assert.equal(source[0].untouched,'keep');
const d=new DataSource(databaseOptions);await d.initialize();const rollback=new Error('ROLLBACK');
try{
 const counts={};for(const stage of ['all','finished','semi','blank']){const r=await productionLibrary(d,stage,'','all',1);counts[stage]=r.total;assert(r.items.every(c=>stage==='all'||c.stage===stage));assert(r.items.length<=25)}assert.equal(counts.all,counts.finished+counts.semi+counts.blank);
 const unlinked=(await d.query("SELECT TOP 1 c.id,c.code FROM ProductionCard c WHERE c.stage='semi' AND NOT EXISTS(SELECT 1 FROM ProductionLink l WHERE l.semiId=c.id)"))[0];assert(unlinked);assert((await productionLibrary(d,'semi',unlinked.code,'all',1)).items.some(c=>c.id===unlinked.id.toLowerCase()));
 const linked=(await d.query("SELECT TOP 1 l.blankId,JSON_VALUE(p.dataJson,'$.orderCode') oc FROM ProductionLink l JOIN Product p ON p.id=l.productId WHERE LEN(JSON_VALUE(p.dataJson,'$.orderCode'))>3"))[0];if(linked){assert((await productionLibrary(d,'blank',linked.oc,'all',1)).total>0)}
 const ownedIds=[];
 await assert.rejects(d.transaction(async m=>{
  const svc=new ProductionService({manager:m,transaction:fn=>fn(m)}),routes=new ProductionRoutes(d);
  const [op]=await m.find(ProductionReference,{where:{kind:'operation',active:true},take:1});const [center]=await m.find(ProductionReference,{where:{kind:'center',active:true},take:1});assert(op&&center);
  const original=(await m.query("SELECT TOP 1 r.id,r.stepsJson FROM ProductionRoute r WHERE r.stepsJson<>'[]'"))[0];
  const make=async(stage,suffix)=>{const id=randomUUID(),code='QA'+id.slice(0,8)+suffix;const c=m.create(ProductionCard,{id,stage,code,identityKey:createHash('sha256').update(id).digest('hex'),nameTr:'Test',unit:'ADET',material:'HSS',active:true,revision:1,updatedAt:new Date(),dataJson:JSON.stringify({mikroProductionSource:{database:'MikroDesktop_SBACNC_TEST',stock:{sto_kod:code},recipes:[],routes:[{URt_SatirNo:0,URt_OpKod:op.code,URt_ismerkezi_tipi:0,URt_IsmerkeziveyaGrupKod:center.code}]}})});await m.save(c);ownedIds.push(id);return c};
  const semi=await make('semi','S'),blank=await make('blank','B'),otherBlank=await make('blank','C');
  const valid={...step(op.code),description:op.name.slice(0,80),workCenterCode:center.code};
  let r=await routes.read(semi.id,'semi',m);r=await routes.save({...r,steps:[valid,{...valid,runSeconds:20}]},m);assert.equal(r.steps.length,2);
  r=await routes.save({...r,steps:[{...valid,runSeconds:30}]},m);assert.equal(r.steps[0].runSeconds,30);
  await assert.rejects(()=>routes.save({...r,revision:r.revision-1,steps:[valid]},m),/başka bir işlem/);
  await assert.rejects(()=>routes.read(semi.id,'blank',m),/bulunamadı/);
  const stored=JSON.parse((await m.findOneByOrFail(ProductionCard,{id:semi.id})).dataJson);assert.equal(stored.routeReplacementRows.length,1);assert.equal(stored.mikroProductionSource.routes.length,1);
  assert.equal((await m.findOneByOrFail(ProductionRoute,{id:original.id})).stepsJson,original.stepsJson);
  // A local unlinked semi can create and revise its 1:1 Blank recipe.
  delete stored.mikroProductionSource;await m.update(ProductionCard,{id:semi.id},{dataJson:JSON.stringify(stored)});
  await assert.rejects(()=>svc.semiRecipe({semiId:semi.id,blankId:blank.id,revision:0},'arge'),/Planlama/);
  let rec=await svc.semiRecipe({semiId:semi.id,blankId:blank.id,revision:0},'planlama');assert.equal(rec.quantity,1);
  rec=await svc.semiRecipe({semiId:semi.id,blankId:otherBlank.id,revision:rec.revision},'planlama');assert.equal(rec.componentId.toLowerCase(),otherBlank.id);
  await assert.rejects(()=>svc.semiRecipe({semiId:semi.id,blankId:blank.id,revision:0},'planlama'),/değişti/);
  throw rollback;
 }),e=>e===rollback);
 for(const id of ownedIds)assert.equal(await d.manager.findOneBy(ProductionCard,{id}),null);
 console.log('PASS: library counts/types, unlinked cards, partial/order-code search; structural route copy, repeat saves, concurrency, stage isolation, recipe edits and permissions. SQL changes rolled back; no Mikro writes.');
}finally{await d.destroy()}
