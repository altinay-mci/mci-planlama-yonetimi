import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {validateConfig} from '../packages/core/dist/index.js';
process.argv.push('migration:activate-pending-schemes');
const {default:data}=await import('../apps/api/dist/database.js');
const {SchemeEntity,ChangeEntity}=await import('../apps/api/dist/entities.js');
try{
 await data.initialize();assert.equal(data.options.database,'MciProductPilot');
 const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const result=await data.transaction(async m=>{
  assert((await m.query("DECLARE @r int;EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r result"))[0].result>=0);
  const rows=await m.find(SchemeEntity),latest=new Map();
  for(const row of rows){if(JSON.parse(row.configJson).sourceOnly)continue;const current=latest.get(row.groupId);if(!current||row.version>current.version)latest.set(row.groupId,row)}
  const pending=[...latest.values()].filter(s=>!s.active);
  for(const row of pending)validateConfig(JSON.parse(row.configJson));
  if(process.argv.includes('--apply')&&pending.length){
   const dir=resolve('.local/algorithm-backups');await mkdir(dir,{recursive:true});await writeFile(resolve(dir,Date.now()+'-before-pending-activation.json'),JSON.stringify(rows,null,2),{flag:'wx'});
   for(const row of pending){await m.update(SchemeEntity,{groupId:row.groupId,active:true},{active:false});await m.update(SchemeEntity,{id:row.id},{active:true});await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'ALGORITHM_ACTIVATED',detailsJson:JSON.stringify({schemeId:row.id,version:row.version,bulkPendingSave:true}),createdAt:new Date()})}
   const after=await m.find(SchemeEntity);for(const row of pending){assert.equal(after.find(r=>r.id===row.id)?.active,true);assert.equal(after.filter(r=>r.groupId===row.groupId&&r.active).length,1)}
  }
  return {applied:process.argv.includes('--apply'),count:pending.length,items:pending.map(s=>({id:s.id,name:s.name}))};
 });console.log(JSON.stringify(result,null,2));
}finally{if(data.isInitialized)await data.destroy()}
