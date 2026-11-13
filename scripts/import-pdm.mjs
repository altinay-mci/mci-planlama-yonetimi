import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {resolve,basename,win32} from 'node:path';
import {buildPdmPlan} from './pdm-model.mjs';
const source=JSON.parse(readFileSync('.local/pdm-extract.json','utf8'));
assert.equal(createHash('sha256').update(readFileSync(source.sourcePath)).digest('hex'),source.sha256,'Kaynak dosya değişti; yeniden inceleyin.');
const plan=buildPdmPlan(source);
if(!process.argv.includes('--apply')){console.log(JSON.stringify(plan.summary,null,2));process.exit(0);}
process.argv.push('migration:pdm-import');
const {default:data}=await import('../apps/api/dist/database.js');
const {ProductEntity,FamilyEntity,SchemeEntity,ChangeEntity}=await import('../apps/api/dist/entities.js');
try{
  await data.initialize();assert.equal(data.options.database,'MciProductPilot');
  const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");assert.equal(owner[0]?.owner,resolve('.'));
  const previous=await data.query("SELECT [detailsJson] FROM [ChangeLog] WHERE [action]='PDM_IMPORTED' AND JSON_VALUE([detailsJson],'$.sourceHash')=@0",[source.sha256]);
  if(previous.length){console.log('Bu kaynak daha önce aktarıldı; ürünlere müdahale edilmedi.');console.log(previous[0].detailsJson);}
  else{
    const backupFolder=(await data.query("SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) AS folder"))[0].folder;
    if(!backupFolder)throw new Error('SQL yedek klasörü bulunamadı; aktarım başlamadı.');
    const backupPath=win32.join(backupFolder,`MciProductPilot-before-pdm-${Date.now()}.bak`);
    await data.query(`BACKUP DATABASE [MciProductPilot] TO DISK=N'${backupPath.replaceAll("'","''")}' WITH COPY_ONLY,CHECKSUM;`);
    writeFileSync('.local/pdm-before-backup.json',JSON.stringify({backupPath,at:new Date().toISOString(),sourceHash:source.sha256},null,2));
    console.log('Aktarım öncesi COPY_ONLY/CHECKSUM SQL yedeği alındı.');
    const result=await data.transaction(async manager=>{
      const locks=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000; SELECT @r AS result;");if(Number(locks[0].result)<0)throw new Error('Yazma kilidi alınamadı.');
      const repeated=await manager.query("SELECT COUNT(*) AS total FROM [ChangeLog] WHERE [action]='PDM_IMPORTED' AND JSON_VALUE([detailsJson],'$.sourceHash')=@0",[source.sha256]);assert.equal(repeated[0].total,0,'Kaynak başka işlem tarafından aktarıldı.');
      assert.equal(await manager.count(ProductEntity),0,'Pilot ürünleri boş değil; mevcut kayıtların üzerine yazılmadı.');
      const schemeIds={};
      const now=new Date();
      for(const [system,config]of Object.entries(plan.configs)){
        const id=randomUUID();schemeIds[system]=id;
        await manager.insert(SchemeEntity,{id,groupId:id,version:1,name:config.name,active:false,configJson:JSON.stringify(config),createdAt:now});
      }
      // Ürün içermeyen eski deneme tahsislerini PDM aileleriyle uzlaştır; ürün kısa kodları kaynakta aynen kalır.
      await manager.query('UPDATE [ProductFamily] SET [shortCode]=NULL;');
      const existing=await manager.find(FamilyEntity);const families=[];const familyIds=new Map();
      for(const [articleCode,codes]of plan.familyCodes){
        const code=[...codes][0];const shortCode=codes.size===1&&plan.codeFamilies.get(code).size===1?code:null;
        const old=existing.find(f=>f.articleCode===articleCode);const id=old?.id??randomUUID();familyIds.set(articleCode,id);
        if(old)await manager.update(FamilyEntity,{id},{shortCode});else families.push({id,articleCode,shortCode,createdAt:now});
      }
      for(let i=0;i<families.length;i+=100)await manager.insert(FamilyEntity,families.slice(i,i+100));
      const products=plan.products.map(p=>({id:randomUUID(),kind:'standard',code:p.code,baseCode:p.base,schemeId:schemeIds[p.system],familyId:familyIds.get(p.details.articleCode),technicalKey:p.technicalKey,identityKey:p.identityKey,nameTr:p.details.nameTr,nameEn:p.details.nameEn,dataJson:JSON.stringify({...p.details,schemeId:schemeIds[p.system]}),active:true,revision:1,createdAt:now,updatedAt:now}));
      for(let i=0;i<products.length;i+=60){await manager.insert(ProductEntity,products.slice(i,i+60));if(i%1200===0)console.log(`${Math.min(i+60,products.length)} / ${products.length} ürün hazırlandı (transaction henüz tamamlanmadı).`);}
      const logs=products.map((p,i)=>({id:randomUUID(),productId:p.id,role:'planlama',action:'PDM_PRODUCT_IMPORTED',detailsJson:JSON.stringify({sourceHash:source.sha256,sheet:plan.products[i].details.source.sheet,row:plan.products[i].details.source.row,code:p.code}),createdAt:now}));
      for(let i=0;i<logs.length;i+=150)await manager.insert(ChangeEntity,logs.slice(i,i+150));
      const summary={...plan.summary,sourceName:basename(source.sourcePath),importedAt:now.toISOString(),backupPath};
      await manager.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'PDM_IMPORTED',detailsJson:JSON.stringify(summary),createdAt:now});
      assert.equal(await manager.count(ProductEntity),plan.products.length);
      return summary;
    });
    writeFileSync('.local/pdm-import-result.json',JSON.stringify(result,null,2));
    console.log(JSON.stringify({imported:result.total,sharedCodes:result.sharedCodes,familyConflicts:result.familyConflicts.length,notes:result.notes.length}));
  }
}finally{if(data.isInitialized)await data.destroy();}
