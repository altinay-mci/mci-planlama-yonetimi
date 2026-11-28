// Isolated test rows only; every SQL transaction is rolled back. No existing row is changed.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {mikroSqlSettings} from '../apps/api/dist/mikro-sql-settings.js';
import {firstJobRecords,accountingFields} from '../apps/api/dist/request-first-job.js';
import {jobDeletionSource,deleteJobUserFields} from '../apps/api/dist/work-order-delete.js';
const sql=createRequire(new URL('../apps/api/package.json',import.meta.url))('mssql'),pool=await mikroSqlSettings.open();
const query=async(db,text,params={})=>{const r=new sql.Request(db);for(const[k,v]of Object.entries(params))r.input(k,v);return (await r.query(text)).recordset??[];};
const snapshot=async()=>{const result={};for(const[t,key]of [['ISEMIRLERI','is_Guid'],['ISEMIRLERI_USER','Record_uid']]){const rows=await query(pool,'SELECT * FROM dbo.'+t+' ORDER BY '+key);result[t]={rows:rows.length,hash:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};}return result;};
try{
 assert.equal((await query(pool,'SELECT DB_NAME() name'))[0].name,'MikroDesktop_SBACNC_TEST');
 const baseline=await snapshot();
 for(const failReadback of [false,true]){
  const tx=new sql.Transaction(pool);await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
  try{
   const params=Object.fromEntries(Object.values(accountingFields).map(([,field])=>[field,''])),fixtures=[];
   for(let n=0;n<2;n++){
    const header=firstJobRecords({}, {},null,params).header;
    Object.assign(header,{is_Guid:randomUUID(),is_Kod:'UDT'+randomUUID().replaceAll('-','').slice(0,20),is_Ismi:'USER silme geri alma testi',is_EmriDurumu:0});
    const keys=Object.keys(header),values=Object.fromEntries(keys.map((k,i)=>['v'+i,header[k]]));
    await query(tx,'INSERT dbo.ISEMIRLERI ('+keys.map(k=>'['+k+']').join(',')+') VALUES ('+keys.map((_,i)=>'@v'+i).join(',')+')',values);
    await query(tx,'INSERT dbo.ISEMIRLERI_USER(Record_uid,Statu,Aciklama) VALUES(@id,@status,@description)',{id:header.is_Guid,status:'Deneme',description:'Yalnız bu kaydın alanları silinir '+n});fixtures.push(header);
   }
   const target=fixtures[0],other=fixtures[1],source=await jobDeletionSource((q,p)=>query(tx,q,p),target.is_Kod,true);
   assert.equal(source.userFields.length,1);assert.equal(source.userFields[0].Aciklama,'Yalnız bu kaydın alanları silinir 0');
   await query(tx,'SAVE TRANSACTION before_user_delete');
   const remove=()=>deleteJobUserFields(async(q,p)=>{const rows=await query(tx,q,p);return failReadback&&q.startsWith('SELECT')?[{Record_uid:target.is_Guid}]:rows;},source);
   if(failReadback)await assert.rejects(remove,/silinmesi doğrulanamadı/);
   else{
    await remove();await query(tx,'DELETE dbo.ISEMIRLERI WHERE is_Guid=@id',{id:target.is_Guid});
    assert.equal((await query(tx,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Guid=@id',{id:target.is_Guid})).length,0);
   }
   assert.equal((await query(tx,'SELECT * FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id',{id:target.is_Guid})).length,0);
   assert.equal((await query(tx,'SELECT * FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id',{id:other.is_Guid})).length,1);
   await query(tx,'ROLLBACK TRANSACTION before_user_delete');
   assert.equal((await query(tx,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Guid=@id',{id:target.is_Guid})).length,1);
   assert.deepEqual(await query(tx,'SELECT * FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id',{id:target.is_Guid}),source.userFields);
  }finally{await tx.rollback();}
  assert.deepEqual(await snapshot(),baseline);
 }
 console.log('PASS: test SQL custom-data backup, exact parent GUID deletion, unrelated custom row preserved, readback failure and rollback restore; existing header/USER row counts and hashes unchanged.');
}finally{await pool.close();}
