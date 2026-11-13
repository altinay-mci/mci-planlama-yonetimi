import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,win32} from 'node:path';
import {createHash} from 'node:crypto';
import {buildRawPlan,applyRawPlan} from './mikro-raw-import-model.mjs';
process.argv.push('migration:import-test-raw');
const {default:data}=await import('../apps/api/dist/database.js');
const plan=buildRawPlan(JSON.parse(readFileSync('.local/mikro-raw-materials-extract.json','utf8').replace(/^\uFEFF/,'')));
const fingerprint=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
try{
 await data.initialize();assert.equal(data.options.database,'MciProductPilot');
 const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const cards=await data.query('SELECT [code],[stage] FROM [ProductionCard]');
 console.log(JSON.stringify({sourceRows:plan.rows.length,existingRaw:cards.filter(c=>c.stage==='raw').length,matchingCodes:plan.rows.filter(row=>cards.some(c=>c.code.toUpperCase()===row.code.toUpperCase())).length}));
 if(process.argv.includes('--apply')){
  const folder=(await data.query("SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) AS folder"))[0].folder;assert.ok(folder);const backupPath=win32.join(folder,`MciProductPilot-before-raw-import-${Date.now()}.bak`);
  await data.query(`BACKUP DATABASE [MciProductPilot] TO DISK=N'${backupPath.replaceAll("'","''")}' WITH COPY_ONLY,CHECKSUM;`);writeFileSync('.local/mikro-raw-import-backup.json',JSON.stringify({backupPath,at:new Date().toISOString()},null,2));
  const result=await data.transaction(async manager=>{
   const lock=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");assert.ok(Number(lock[0].result)>=0);
   const tables=['Product','ProductionCard','ProductionRecipe','ProductionRoute','ProductionLink','ProductionReference','ProductFamily','CodingScheme','GenerationBatch'];const before={};for(const table of tables)before[table]=await manager.query(`SELECT * FROM [${table}] ORDER BY [${table==='ProductionLink'?'productId':'id'}]`);
   const imported=await applyRawPlan(manager,plan);
   for(const table of tables){const after=await manager.query(`SELECT * FROM [${table}] ORDER BY [${table==='ProductionLink'?'productId':'id'}]`);assert.equal(fingerprint(table==='ProductionCard'?after.filter(row=>before[table].some(old=>old.id===row.id)):after),fingerprint(before[table]),`${table} mevcut kayıtları değişti; işlem geri alındı.`);}
   return {...imported,backupPath};
  });writeFileSync('.local/mikro-raw-import-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }
}finally{if(data.isInitialized)await data.destroy();}
