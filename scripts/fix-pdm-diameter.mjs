import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {resolve,win32} from 'node:path';
const source=JSON.parse(readFileSync('.local/pdm-extract.json','utf8'));
const staged=JSON.parse(readFileSync('.local/pdm-diameter-staged.json','utf8'));
const backup=resolve('.local/backups/Product Data Management.before-diameter-20261108.xlsx');
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
assert.equal(hash(source.sourcePath),staged.beforeHash,'Excel eszamanli degismis; islem yapilmadi.');assert.equal(hash(staged.outputPath),staged.afterHash);
process.argv.push('migration:diameter-fix');
const {default:data}=await import('../apps/api/dist/database.js');
const {ProductEntity,ChangeEntity}=await import('../apps/api/dist/entities.js');
let workbookCopied=false;let committed=false;
try{
  await data.initialize();assert.equal(data.options.database,'MciProductPilot');
  const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
  const folder=(await data.query("SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) AS folder"))[0].folder;assert.ok(folder);
  const sqlBackup=win32.join(folder,`MciProductPilot-before-diameter-${Date.now()}.bak`);
  await data.query(`BACKUP DATABASE [MciProductPilot] TO DISK=N'${sqlBackup.replaceAll("'","''")}' WITH COPY_ONLY,CHECKSUM;`);
  const result=await data.transaction(async manager=>{
    const lock=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000; SELECT @r AS result;");if(Number(lock[0].result)<0)throw new Error('Kayit kilidi alinamadi.');
    const rows=await manager.getRepository(ProductEntity).createQueryBuilder('p').where("JSON_VALUE(p.dataJson,'$.diameterCode')=:value",{value:'2,5.000'}).getMany();assert.equal(rows.length,staged.rows);
    const sourceRows=source.sheets.flatMap(s=>s.records).filter(r=>r.values[3]==='2,5.000');assert.deepEqual(rows.map(r=>r.code).sort(),sourceRows.map(r=>r.values[0]).sort());
    const at=new Date();
    for(const p of rows){
      const details=JSON.parse(p.dataJson);const oldDiameter=details.diameterCode;const oldOrder=details.orderCode;const order=`${details.shortCode} 2.500`;
      assert.equal(oldOrder,`${details.shortCode} 2,5.000`);
      details.diameterCode='2.500';details.orderCode=order;
      details.source.corrections??=[];details.source.corrections.push({kind:'diameter-format',at:at.toISOString(),from:oldDiameter,to:'2.500',orderFrom:oldOrder,orderTo:order,workbookHash:staged.afterHash});
      details.source.notes.push('Kullanıcı isteğiyle çap gösterimi 2,5.000 → 2.500 ve bağlı sipariş kodu düzeltildi. Aktarım anındaki ham kaynak saklandı.');
      p.dataJson=JSON.stringify(details);p.revision++;p.updatedAt=at;await manager.save(p);
      await manager.insert(ChangeEntity,{id:randomUUID(),productId:p.id,role:'planlama',action:'DIAMETER_FORMAT_CORRECTED',detailsJson:JSON.stringify({diameterFrom:oldDiameter,diameterTo:'2.500',orderFrom:oldOrder,orderTo:order,workbookBefore:staged.beforeHash,workbookAfter:staged.afterHash}),createdAt:at});
    }
    assert.equal(hash(source.sourcePath),staged.beforeHash);
    copyFileSync(staged.outputPath,source.sourcePath);workbookCopied=true;assert.equal(hash(source.sourcePath),staged.afterHash);
    return {rows:rows.length,beforeHash:staged.beforeHash,afterHash:staged.afterHash,sqlBackup,workbookBackup:backup,sourcePath:source.sourcePath,at:at.toISOString()};
  });
  committed=true;writeFileSync('.local/pdm-diameter-result.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
}catch(error){if(workbookCopied&&!committed)copyFileSync(backup,source.sourcePath);throw error;}
finally{if(data.isInitialized)await data.destroy();}
