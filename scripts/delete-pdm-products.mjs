import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve,win32} from 'node:path';
process.argv.push('migration:delete-pdm');
const {default:data}=await import('../apps/api/dist/database.js');
const fingerprint=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const predicate="(JSON_VALUE(p.[dataJson],'$.source.kind')='pdm' OR EXISTS(SELECT 1 FROM [ChangeLog] c WHERE c.[productId]=p.[id] AND c.[action]='PDM_PRODUCT_IMPORTED'))";
try{
 await data.initialize();assert.equal(data.options.database,'MciProductPilot','Yalnız bu çalışma alanının uygulama veritabanı hedeflenebilir.');
 const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
 const counts=await data.query(`SELECT (SELECT COUNT(*) FROM [Product]) AS total,(SELECT COUNT(*) FROM [Product] p WHERE ${predicate}) AS pdm`);
 const preview={total:Number(counts[0].total),pdm:Number(counts[0].pdm??0),other:Number(counts[0].total)-Number(counts[0].pdm??0)};
 console.log(JSON.stringify({preview}));
 if(!process.argv.includes('--apply')||!preview.pdm)process.exitCode=0;
 else{
  const folder=(await data.query("SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) AS folder"))[0].folder;assert.ok(folder);
  const backupPath=win32.join(folder,`MciProductPilot-before-delete-pdm-${Date.now()}.bak`);
  await data.query(`BACKUP DATABASE [MciProductPilot] TO DISK=N'${backupPath.replaceAll("'","''")}' WITH COPY_ONLY,CHECKSUM;`);
  writeFileSync('.local/pdm-delete-backup.json',JSON.stringify({backupPath,at:new Date().toISOString(),preview},null,2));
  console.log('Silme öncesi COPY_ONLY/CHECKSUM SQL yedeği alındı.');
  const result=await data.transaction(async manager=>{
   const locks=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");assert.ok(Number(locks[0].result)>=0,'Yazma kilidi alınamadı.');
   const targets=await manager.query(`SELECT p.* FROM [Product] p WHERE ${predicate} ORDER BY p.id`);assert.equal(targets.length,preview.pdm,'Ürünler önizleme sonrasında değişti; silme yapılmadı.');
   const idsJson=JSON.stringify(targets.map(p=>p.id));const targetSet="OPENJSON(@0) WITH([id] uniqueidentifier '$')";const q=sql=>manager.query(sql,[idsJson]);
   const others=await q(`SELECT p.* FROM [Product] p WHERE NOT EXISTS(SELECT 1 FROM ${targetSet} d WHERE d.id=p.id) ORDER BY p.id`);
   const preservedTables=['ProductionCard','ProductFamily','CodingScheme'];const preserved={};for(const table of preservedTables)preserved[table]=fingerprint(await manager.query(`SELECT * FROM [${table}] ORDER BY id`));
   const recipes=await q(`SELECT r.* FROM [ProductionRecipe] r JOIN ${targetSet} d ON d.id=r.outputProductId ORDER BY r.id`);
   const routes=await q(`SELECT r.* FROM [ProductionRoute] r JOIN ${targetSet} d ON d.id=r.outputProductId ORDER BY r.id`);
   const links=await q(`SELECT r.* FROM [ProductionLink] r JOIN ${targetSet} d ON d.id=r.productId ORDER BY r.productId`);
   const keptRecipes=fingerprint(await q(`SELECT r.* FROM [ProductionRecipe] r WHERE NOT EXISTS(SELECT 1 FROM ${targetSet} d WHERE d.id=r.outputProductId) ORDER BY r.id`));
   const keptRoutes=fingerprint(await q(`SELECT r.* FROM [ProductionRoute] r WHERE NOT EXISTS(SELECT 1 FROM ${targetSet} d WHERE d.id=r.outputProductId) ORDER BY r.id`));
   const keptLinks=fingerprint(await q(`SELECT r.* FROM [ProductionLink] r WHERE NOT EXISTS(SELECT 1 FROM ${targetSet} d WHERE d.id=r.productId) ORDER BY r.productId`));
   const archive=resolve(`.local/pdm-deleted-snapshot-${Date.now()}.json`);writeFileSync(archive,JSON.stringify({at:new Date().toISOString(),backupPath,products:targets,recipes,routes,links}));
   await q(`DELETE r FROM [ProductionRoute] r JOIN ${targetSet} d ON d.id=r.outputProductId;DELETE r FROM [ProductionRecipe] r JOIN ${targetSet} d ON d.id=r.outputProductId;DELETE r FROM [ProductionLink] r JOIN ${targetSet} d ON d.id=r.productId;`);
   await q(`DELETE b FROM [GenerationBatch] b WHERE EXISTS(SELECT 1 FROM OPENJSON(b.[resultJson],'$.items') j JOIN ${targetSet} d ON d.id=TRY_CONVERT(uniqueidentifier,JSON_VALUE(j.[value],'$.id')));`);
   await q(`UPDATE c SET [productId]=NULL FROM [ChangeLog] c JOIN ${targetSet} d ON d.id=c.productId;DELETE p FROM [Product] p JOIN ${targetSet} d ON d.id=p.id;`);
   assert.equal(fingerprint(await manager.query('SELECT * FROM [Product] ORDER BY id')),fingerprint(others),'Sonradan oluşturulan ürünler değişti.');
   for(const table of preservedTables)assert.equal(fingerprint(await manager.query(`SELECT * FROM [${table}] ORDER BY id`)),preserved[table],`${table} değişti.`);
   assert.equal(fingerprint(await manager.query('SELECT * FROM [ProductionRecipe] ORDER BY id')),keptRecipes);
   assert.equal(fingerprint(await manager.query('SELECT * FROM [ProductionRoute] ORDER BY id')),keptRoutes);
   assert.equal(fingerprint(await manager.query('SELECT * FROM [ProductionLink] ORDER BY productId')),keptLinks);
   const result={deleted:targets.length,remaining:others.length,removedRecipes:recipes.length,removedRoutes:routes.length,removedLinks:links.length,backupPath,archive,at:new Date().toISOString()};
   await manager.query('INSERT INTO [ChangeLog]([id],[productId],[role],[action],[detailsJson],[createdAt]) VALUES(@0,NULL,@1,@2,@3,SYSUTCDATETIME())',[randomUUID(),'planlama','PDM_PRODUCTS_DELETED',JSON.stringify(result)]);
   return result;
  });
  writeFileSync('.local/pdm-delete-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }
}finally{if(data.isInitialized)await data.destroy();}
