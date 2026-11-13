import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
if(!process.argv.includes('--delete-all-pilot-products'))throw new Error('Acik silme parametresi gerekli.');
const {default:data}=await import('../apps/api/dist/database.js');
try{
  await data.initialize();
  assert.equal(data.options.database,'MciProductPilot','Yalniz yerel pilot DB temizlenebilir.');
  const owner=await data.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");
  assert.equal(owner[0]?.owner,resolve('.'),'Workspace sahipligi farkli; islem yapilmadi.');
  const result=await data.transaction(async manager=>{
    const locks=await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000; SELECT @r AS result;");
    if(Number(locks[0].result)<0)throw new Error('Kayit kilidi alinamadi; silme yapilmadi.');
    const before=await manager.query('SELECT COUNT(*) AS total FROM [Product]');
    // Audit geçmişi korunur; silinen ürüne bağlı FK boşaltılır. Eski istekler silinen ürün döndürmemeli.
    await manager.query('UPDATE [ChangeLog] SET [productId]=NULL WHERE [productId] IS NOT NULL; DELETE FROM [GenerationBatch]; DELETE FROM [Product];');
    await manager.query('INSERT INTO [ChangeLog]([id],[productId],[role],[action],[detailsJson],[createdAt]) VALUES(@0,NULL,@1,@2,@3,SYSUTCDATETIME())',[randomUUID(),'planlama','PILOT_PRODUCTS_CLEARED',JSON.stringify({count:before[0].total,reason:'Kullanıcının tüm oluşturduğu ürünleri silme talebi. Algoritmalar ve aile kısa kod tahsisleri korundu.'})]);
    return {deleted:Number(before[0].total),remaining:Number((await manager.query('SELECT COUNT(*) AS total FROM [Product]'))[0].total)};
  });
  console.log(JSON.stringify(result));
}finally{if(data.isInitialized)await data.destroy();}
