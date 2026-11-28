import {randomUUID} from 'node:crypto';import {resolve} from 'node:path';import assert from 'node:assert/strict';
import {tapGroups,tapGroupCode,validateConfig} from '../packages/core/dist/index.js';
process.argv.push('migration:prepare-tap-group-drafts');
const {default:data}=await import('../apps/api/dist/database.js'),{SchemeEntity,ChangeEntity}=await import('../apps/api/dist/entities.js');
try{await data.initialize();assert.equal(data.options.database,'MciProductPilot');const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const result=await data.transaction(async m=>{assert((await m.query("DECLARE @r int;EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r result"))[0].result>=0);const rows=await m.find(SchemeEntity),created=[];
  for(const source of rows.filter(s=>s.active&&!JSON.parse(s.configJson).sourceOnly&&tapGroupCode(JSON.parse(s.configJson))==='180'))for(const group of tapGroups.filter(g=>g.code!=='180')){
   const config=JSON.parse(source.configJson);if(rows.some(s=>{const c=JSON.parse(s.configJson);return !c.sourceOnly&&c.threadSystem===config.threadSystem&&tapGroupCode(c)===group.code}))continue;
   config.components.find(c=>c.key==='mainGroup').fixed=group.code;config.name=(group.code+' · '+group.label+' · '+source.name).slice(0,120);validateConfig(config);const id=randomUUID(),row=m.create(SchemeEntity,{id,groupId:id,version:1,name:config.name,active:false,configJson:JSON.stringify(config),createdAt:new Date()});
   if(process.argv.includes('--apply')){await m.save(row);await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'TAP_GROUP_DRAFT_PREPARED',detailsJson:JSON.stringify({schemeId:id,sourceSchemeId:source.id,tapGroup:group.code,active:false,manualOptionsPending:['series','blank','tolerance']}),createdAt:new Date()})}created.push({id,name:row.name,active:false});
  }return created;});console.log(JSON.stringify({applied:process.argv.includes('--apply'),count:result.length,items:result},null,2));
}finally{if(data.isInitialized)await data.destroy()}
