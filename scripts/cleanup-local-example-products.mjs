import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,win32} from 'node:path';
import {execFileSync} from 'node:child_process';
process.argv.push('migration:cleanup-examples');
const {default:data}=await import('../apps/api/dist/database.js');
const apply=process.argv.includes('--apply'),expected=['180667021040003','180747132040004','9752283039'].sort(),folder=resolve('.local/example-cleanup-'+Date.now());
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const tables=['Product','ProductFamily','ProductionCard','ProductionLink','ProductionRecipe','ProductionRecipeLine','ProductionRoute','ProductionTemplate','GenerationBatch','ProductionFieldConsumable'];
const protectedTables=['CodingScheme','ProductionReference','ProductionConsumable','ProductionExternalStock'];
try{
 await data.initialize();assert.equal(data.options.database,'MciProductPilot');const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const products=await data.query('SELECT id,code,revision FROM Product ORDER BY code');assert.deepEqual(products.map(p=>p.code).sort(),expected,'Ürün listesi değişmiş; temizlik kapsamı yeniden incelenmeli.');
 await mkdir(folder,{recursive:true});let backupPath;
 if(apply){const sqlFolder=(await data.query("SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) AS folder"))[0].folder;assert.ok(sqlFolder);backupPath=win32.join(sqlFolder,'MciProductPilot-before-example-cleanup-'+Date.now()+'.bak');await data.query("BACKUP DATABASE [MciProductPilot] TO DISK=N'"+backupPath.replaceAll("'","''")+"' WITH COPY_ONLY,CHECKSUM");execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-File',resolve('scripts/verify-product-reset-backup.ps1'),'-BackupPath',backupPath],{stdio:'pipe',windowsHide:true});}
 const result=await data.transaction(async m=>{
  const lock=await m.query("DECLARE @r int;EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result");assert.ok(lock[0].result>=0);
  assert.deepEqual(await m.query('SELECT id,code,revision FROM Product ORDER BY code'),products,'Ürünler yedekleme sırasında değişti; silme yapılmadı.');
  const before={};for(const table of tables)before[table]=await m.query('SELECT * FROM ['+table+'] ORDER BY ['+(table==='ProductionLink'?'productId':'id')+']');
  const fingerprints={};for(const table of protectedTables)fingerprints[table]=hash(await m.query('SELECT * FROM ['+table+'] ORDER BY id'));
  const raw=before.ProductionCard.filter(c=>c.stage==='raw');assert.ok(before.ProductionRecipe.every(r=>r.outputProductId||before.ProductionCard.some(c=>c.id.toLowerCase()===r.outputCardId?.toLowerCase()&&c.stage!=='raw')),'Ham madde kartına ait reçete var; otomatik silinmez.');
  await writeFile(folder+'/before.json',JSON.stringify({backupPath,at:new Date().toISOString(),tables:before,protectedFingerprints:fingerprints},null,2));
  const counts=Object.fromEntries(Object.entries(before).map(([k,v])=>[k,k==='ProductionCard'?v.filter(c=>c.stage!=='raw').length:v.length]));
  if(apply){
   await m.query('DELETE FROM ProductionRecipeLine');await m.query('DELETE FROM ProductionRoute');await m.query('DELETE FROM ProductionTemplate');await m.query('DELETE FROM ProductionRecipe');await m.query('DELETE FROM ProductionLink');
   await m.query('DELETE FROM ProductionFieldConsumable WHERE productId IN (SELECT id FROM Product)');
   await m.query('UPDATE ChangeLog SET productId=NULL WHERE productId IN (SELECT id FROM Product)');await m.query('DELETE FROM GenerationBatch');await m.query('DELETE FROM Product');await m.query('DELETE FROM ProductFamily');await m.query("DELETE FROM ProductionCard WHERE stage IN ('blank','semi')");
   for(const table of protectedTables)assert.equal(hash(await m.query('SELECT * FROM ['+table+'] ORDER BY id')),fingerprints[table],table+' değişti; işlem geri alındı.');
   assert.equal(hash(await m.query('SELECT * FROM ProductionCard ORDER BY id')),hash(raw),'Ham madde kartları değişti; işlem geri alındı.');
   for(const table of ['Product','ProductFamily','ProductionLink','ProductionRecipe','ProductionRecipeLine','ProductionRoute','ProductionTemplate','GenerationBatch'])assert.equal((await m.query('SELECT COUNT(*) AS n FROM ['+table+']'))[0].n,0,table+' boş değil.');
   await m.query('INSERT INTO ChangeLog(id,productId,role,action,detailsJson,createdAt) VALUES(@0,NULL,@1,@2,@3,SYSUTCDATETIME())',[randomUUID(),'planlama','EXAMPLE_PRODUCTS_CLEANED',JSON.stringify({counts,folder,backupPath,at:new Date().toISOString(),preservedRaw:raw.length})]);
  }
  return {apply,deleted:apply?counts:null,preview:counts,preservedRaw:raw.length,backupPath,folder};
 });await writeFile(folder+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{if(data.isInitialized)await data.destroy()}
