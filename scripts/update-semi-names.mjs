import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
process.argv.push('migration:semi-names');
const {default:data}=await import('../apps/api/dist/database.js');
const {ProductionService}=await import('../apps/api/dist/production.service.js');
const {ProductionLink,ProductionCard}=await import('../apps/api/dist/production.entities.js');
const {ProductEntity,SchemeEntity,ChangeEntity}=await import('../apps/api/dist/entities.js');
const apply=process.argv.includes('--apply');
try{
 await data.initialize();assert.equal(data.options.database,'MciProductPilot');
 const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const result=await data.transaction(async m=>{
  const lock=await m.query("DECLARE @r int;EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");assert.ok(lock[0].result>=0);
  const service=new ProductionService(data),rules=await service.rules(m),links=await m.find(ProductionLink),changes=[],skipped=[];
  for(const id of new Set(links.map(l=>l.semiId.toLowerCase()))){
   const card=await m.findOneByOrFail(ProductionCard,{id});const linked=links.filter(l=>l.semiId.toLowerCase()===id);const names=new Set();
   for(const link of linked){const p=await m.findOneByOrFail(ProductEntity,{id:link.productId});if(p.kind!=='standard')continue;const s=await m.findOneByOrFail(SchemeEntity,{id:p.schemeId});try{const expected=service.derive(p,s,rules.config).semi;if(expected.code===card.code)names.add(expected.nameTr)}catch{}}
   if(names.size!==1){skipped.push({code:card.code,reason:'Tek bir standart isim eşleşmesi yok'});continue}const name=[...names][0];if(name===card.nameTr)continue;
   assert.ok(name.length<=127,card.code+': yeni ad Mikro uzunluğunu aşıyor');changes.push({before:{...card},afterName:name});
  }
  if(apply&&changes.length){fs.writeFileSync('.local/semi-name-backup-'+Date.now()+'.json',JSON.stringify(changes,null,2));for(const c of changes)await m.update(ProductionCard,{id:c.before.id},{nameTr:c.afterName,revision:c.before.revision+1,updatedAt:new Date()});await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'SEMI_NAMES_ENRICHED',detailsJson:JSON.stringify(changes.map(c=>({code:c.before.code,before:c.before.nameTr,after:c.afterName}))),createdAt:new Date()});}
  return {apply,changed:changes.length,skipped,changes:changes.map(c=>({code:c.before.code,before:c.before.nameTr,after:c.afterName}))};
 });console.log(JSON.stringify(result,null,2));
}finally{if(data.isInitialized)await data.destroy()}
