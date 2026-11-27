import {validateSqlTarget} from './planning-write-policy.js';
import {requireMikroOnline} from './offline-state.js';
import {BadRequestException,ConflictException,Injectable} from '@nestjs/common';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {MikroApiService} from './mikro-api.service.js';
const sql=createRequire(import.meta.url)('mssql');
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const equal=(a:unknown,b:unknown)=>Math.abs(Number(a)-Number(b))<1e-7;
const guid=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toUpperCase();
type Edit={kind:'receipt';id:string;job:string;completed:number;defective:number;reason:string};
const folder='.local/mikro-sql/receipt-edits';
const fail=(message:string):never=>{throw new BadRequestException(message)};
@Injectable()
export class ReceiptSqlService{
 constructor(private readonly mikro:MikroApiService){}
 private async pool(role:string){await requireMikroOnline();
  const status=await this.mikro.status(role);if(role!=='planlama'||status.settings.firmCode!=='SBACNC_TEST')fail('SQL fiş düzeltmesi yalnız Planlama ve SBACNC_TEST için kullanılabilir.');
  const cfg=JSON.parse(await readFile('.local/mikro-sql/settings.json','utf8'));
  validateSqlTarget((await this.mikro.writePolicy(role)).target,cfg);
  const secret=spawnSync('pwsh.exe',['-NoProfile','-NonInteractive','-File','scripts/mikro-secrets.ps1','-Mode','Unprotect'],{input:cfg.cipher,encoding:'utf8',windowsHide:true,timeout:10000});
  if(secret.status!==0)fail('SQL bağlantı bilgisi açılamadı.');
  const pool=await new sql.ConnectionPool({server:cfg.server,user:cfg.user,password:secret.stdout.trimEnd(),database:cfg.database,options:{encrypt:true,trustServerCertificate:true},connectionTimeout:12000,requestTimeout:30000}).connect();
  if((await pool.request().query('SELECT DB_NAME() name')).recordset[0]?.name!==cfg.database){await pool.close();fail('SQL veritabanı doğrulanamadı.');}return pool;
 }
 private async query(db:any,text:string,params:Record<string,unknown>={}){const r=new sql.Request(db);for(const [k,v] of Object.entries(params))r.input(k,v);return (await r.query(text)).recordset??[];}
 private validate(input:Edit){if(!/^[\da-f-]{36}$/i.test(guid(input.id))||!input.job||input.job.length>25||![input.completed,input.defective].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1e8)||!input.reason||input.reason.trim().length<3||input.reason.length>250)fail('Geçersiz fiş düzeltme bilgileri.');}
 private async source(db:any,input:Edit,lock=false){
  const hint=lock?' WITH(UPDLOCK,HOLDLOCK)':'';
  const jobs=await this.query(db,`SELECT * FROM dbo.ISEMIRLERI${hint} WHERE is_Kod=@job AND is_iptal=0`,{job:input.job});
  if(jobs.length!==1||jobs[0].is_kilitli||Number(jobs[0].is_EmriDurumu)===2)fail('İş emri kapalı, kilitli veya bulunamadı.');
  const rows=await this.query(db,`SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI${hint} WHERE OpT_Guid=@id AND OpT_IsEmriKodu=@job AND OpT_iptal=0`,{id:guid(input.id),job:input.job});
  const row=rows[0];if(rows.length!==1||row.OpT_kilitli)fail('Tamamlama fişi satırı bulunamadı veya kilitli.');
  const routes=await this.query(db,`SELECT * FROM dbo.URETIM_ROTA_PLANLARI${hint} WHERE RtP_Guid=@id AND RtP_iptal=0`,{id:row.OpT_RotaPlan_uid});
  const route=routes[0];if(routes.length!==1||route.RtP_kilitli||route.Rtp_Kilitli_fl||route.RtP_Kapandi_fl||route.RtP_IsEmriKodu!==input.job||route.RtP_UrunKodu!==row.OpT_UrunKodu||route.RtP_OperasyonKodu!==row.OpT_OperasyonKodu||Number(route.RtP_OperasyonSafhaNo)!==Number(row.OpT_OperasyonSafhaNo))fail('Rota bağlantısı uyuşmuyor, kapalı veya kilitli.');
  const stocks=await this.query(db,'SELECT sto_birim1_ad unit FROM dbo.STOKLAR WHERE sto_kod=@code AND sto_iptal=0',{code:row.OpT_UrunKodu});
  if(!/^(ADET|AD|PCS)$/i.test(stocks[0]?.unit??''))fail('Yalnız adet birimli fişler desteklenir.');
  const receipts=await this.query(db,`SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI${hint} WHERE OpT_RotaPlan_uid=@id AND OpT_iptal=0 ORDER BY OpT_Guid`,{id:row.OpT_RotaPlan_uid});
  const completed=receipts.reduce((n:number,r:any)=>n+Number(r.OpT_TamamlananMiktar),0),defective=receipts.reduce((n:number,r:any)=>n+Number(r.Opt_BozukMiktar),0);
  if(!equal(completed,route.RtP_TamamlananMiktar)||!equal(defective,route.RtP_BozukMiktar))fail('Rota toplamları fişlerle uyuşmuyor; mevcut tutarsızlığı Mikro’da düzeltin.');
  return {row,route,receipts,job:jobs[0]};
 }
 private patch(row:any,input:Edit){
  const patch:Record<string,number>={OpT_TamamlananMiktar:input.completed,Opt_BozukMiktar:input.defective};
  for(let n=2;n<=4;n++){
   const completed=Number(row['Opt_TamamlananMiktar'+n]),defective=Number(row['Opt_BozukMiktar'+n]);
   if(completed!==0&&!equal(completed,row.OpT_TamamlananMiktar)||defective!==0&&!equal(defective,row.Opt_BozukMiktar))fail('Farklı birim katsayısı içeren fişi Mikro’da düzeltin.');
   const active=completed!==0||defective!==0;
   patch['Opt_TamamlananMiktar'+n]=active?input.completed:0;patch['Opt_BozukMiktar'+n]=active?input.defective:0;
  }
  return patch;
 }
 async hasTicket(token:string){if(!/^[\da-f-]{36}$/i.test(token))return false;try{await readFile(folder+'/'+token+'.json');return true}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return false;throw e;}}
 async preview(input:Edit,role:string){this.validate(input);const pool=await this.pool(role);try{const before=await this.source(pool,input),patch=this.patch(before.row,input);if(equal(before.row.OpT_TamamlananMiktar,input.completed)&&equal(before.row.Opt_BozukMiktar,input.defective))fail('Değişiklik yapılmadı.');const ticket={token:randomUUID(),input,expires:Date.now()+600000,status:'pending',fingerprint:digest(before),before:{completed:Number(before.row.OpT_TamamlananMiktar),defective:Number(before.row.Opt_BozukMiktar),series:before.row.OpT_EvrakNoSeri,number:before.row.OpT_EvrakNoSira,line:before.row.OpT_EvrakSatirNo},patch};await mkdir(folder,{recursive:true});await writeFile(folder+'/'+ticket.token+'.json',JSON.stringify(ticket));return ticket;}finally{await pool.close();}}
 async confirm(token:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'OperationCorrection');
  if(!/^[\da-f-]{36}$/i.test(token))fail('Geçersiz onay.');const ticket=JSON.parse(await readFile(folder+'/'+token+'.json','utf8'));const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{
   await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
   await this.query(tx,"DECLARE @r int EXEC @r=sys.sp_getapplock @Resource=N'MCi-receipt-edit',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000 IF @r<0 THROW 51000,'Fis kilidi alinamadi',1");
   await this.query(tx,"IF OBJECT_ID(N'dbo.MCI_RECEIPT_EDIT_LOG',N'U') IS NULL CREATE TABLE dbo.MCI_RECEIPT_EDIT_LOG(token uniqueidentifier NOT NULL PRIMARY KEY,receipt_id uniqueidentifier NOT NULL,job nvarchar(25) NOT NULL,reason nvarchar(250) NOT NULL,before_json nvarchar(max) NOT NULL,after_json nvarchar(max) NOT NULL,created_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME())");
   const ledger=await this.query(tx,'SELECT token FROM dbo.MCI_RECEIPT_EDIT_LOG WITH(UPDLOCK,HOLDLOCK) WHERE token=@token',{token});
   if(ledger.length){await tx.rollback();open=false;return {job:ticket.input.job,message:'Tamamlama fişi daha önce SQL üzerinden güncellendi.'};}
   if(ticket.status!=='pending'||Date.now()>ticket.expires)throw new ConflictException('Onay kullanılmış veya süresi dolmuş; tekrar kontrol edin.');
   const before=await this.source(tx,ticket.input,true);if(digest(before)!==ticket.fingerprint)throw new ConflictException('Fiş, rota veya iş emri değişmiş. Yeniden kontrol edin.');
   const patch=this.patch(before.row,ticket.input);if(digest(patch)!==digest(ticket.patch))throw new ConflictException('Düzeltme içeriği değişmiş.');
   await mkdir(folder+'/audit',{recursive:true});await writeFile(folder+'/audit/'+token+'-before.json',JSON.stringify(before,null,2));
   const params={id:guid(ticket.input.id),...Object.fromEntries(Object.values(patch).map((v,n)=>['v'+n,v]))};
   const updated=await this.query(tx,'UPDATE dbo.URETIM_OPERASYON_HAREKETLERI SET '+Object.keys(patch).map((k,n)=>k+'=@v'+n).join(',')+',OpT_lastup_date=GETDATE(),OpT_degisti=1 OUTPUT inserted.OpT_Guid id WHERE OpT_Guid=@id',params);if(updated.length!==1)throw new ConflictException('Tek fiş satırı güncellenemedi.');
   await this.query(tx,'UPDATE dbo.URETIM_ROTA_PLANLARI SET RtP_TamamlananMiktar=@completed,RtP_BozukMiktar=@defective,RtP_lastup_date=GETDATE(),RtP_degisti=1 WHERE RtP_Guid=@id',{id:before.route.RtP_Guid,completed:Number(before.route.RtP_TamamlananMiktar)+ticket.input.completed-Number(before.row.OpT_TamamlananMiktar),defective:Number(before.route.RtP_BozukMiktar)+ticket.input.defective-Number(before.row.Opt_BozukMiktar)});
   const after=await this.source(tx,ticket.input,true);
   for(const [k,v] of Object.entries(patch))if(!equal(after.row[k],v))throw new ConflictException('Fiş güncellemesi doğrulanamadı.');
   const normalized={...after.row,...Object.fromEntries([...Object.keys(patch),'OpT_lastup_date','OpT_degisti'].map(k=>[k,before.row[k]]))};
   const normalizedRoute={...after.route,...Object.fromEntries(['RtP_TamamlananMiktar','RtP_BozukMiktar','RtP_lastup_date','RtP_degisti'].map(k=>[k,before.route[k]]))};
   const others=(s:any)=>s.receipts.filter((r:any)=>guid(r.OpT_Guid)!==guid(ticket.input.id));
   if(digest(normalized)!==digest(before.row)||digest(normalizedRoute)!==digest(before.route)||digest(others(after))!==digest(others(before))||digest(after.job)!==digest(before.job))throw new ConflictException('Beklenmeyen alan değişikliği; işlem geri alındı.');
   await this.query(tx,'INSERT dbo.MCI_RECEIPT_EDIT_LOG(token,receipt_id,job,reason,before_json,after_json) VALUES(@token,@id,@job,@reason,@before,@after)',{token,id:guid(ticket.input.id),job:ticket.input.job,reason:ticket.input.reason,before:JSON.stringify(before),after:JSON.stringify(after)});
   if(dryRun){await tx.rollback();open=false;return {dryRun:true,message:'SQL güncellemesi doğrulandı ve geri alındı.'};}
   await tx.commit();open=false;
   ticket.status='done';await writeFile(folder+'/'+token+'.json',JSON.stringify(ticket));return {job:ticket.input.job,message:'Tamamlanan ve bozuk miktarlar SQL üzerinden güncellendi; rota toplamları doğrulandı.'};
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close();}
 }
}
