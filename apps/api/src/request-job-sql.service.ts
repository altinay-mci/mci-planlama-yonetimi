import {applyVisualRouteTimes} from './visual-route-timing.js';
import {DataSource} from 'typeorm';
import {requestRouteIssues} from './request-route-issues.js';
import {recipeOptions,selectRecipeMaterials,type MaterialSelection} from './request-material-selection.js';
import {requestRecipeIssues} from './request-recipe-issues.js';
import {requireMikroOnline} from './offline-state.js';
import {checkProductionInputStock} from './production-stock-guard.js';
import {BadRequestException,ConflictException,Injectable,Optional} from '@nestjs/common';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {MikroApiService} from './mikro-api.service.js';
const sql=createRequire(import.meta.url)('mssql');
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sameRow=(a:any,b:any)=>a&&Object.keys(b).every(k=>{const x=a[k],y=b[k];if(y instanceof Date)return x instanceof Date&&Math.abs(x.getTime()-y.getTime())<4;if(typeof y==='string'&&/^[a-f0-9-]{36}$/i.test(y))return String(x).toUpperCase()===y.toUpperCase();if(typeof y==='number')return typeof x==='number'&&Math.abs(x-y)<=1e-9;return x===y});
const fail=(s:string):never=>{throw new BadRequestException(s)};
type RequestProfile={request:string;product:string;number:number;series:string;job:string};
const tables=['ISEMIRLERI','URETIM_MALZEME_PLANLAMA','URETIM_ROTA_PLANLARI','SIPARIS_ESLEME'];
@Injectable()
export class RequestJobSqlService {
 private profile:RequestProfile={request:'',product:'',number:0,series:'',job:''};
 private materialSelections:MaterialSelection[]=[];
 private materialRevision?:string;
 private sqlNow:Date|undefined;
 private planningNote:string|undefined;
 constructor(private readonly mikro:MikroApiService,@Optional() private readonly data?:DataSource){}
 private async reopenSource(db:any,job:string){
  const records=await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WITH(UPDLOCK,HOLDLOCK) WHERE is_Kod=@job AND is_iptal=0',{job});
  const header=records[0];if(records.length!==1||header.is_EmriDurumu!==2)fail('Yalnız kapalı iş emri tekrar aktif edilebilir.');
  if(header.is_kilitli||header.is_hidden)fail('İş emri kilitli veya gizli; tekrar aktifleştirilemez.');
  const rows=await this.reopenRows(db,job);
  return {header,rows};
 }
 private async reopenRows(db:any,job:string){
  const rows=[
   await this.query(db,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job ORDER BY upl_Guid',{job}),
   await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_Guid',{job}),
   await this.query(db,'SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job ORDER BY OpT_Guid',{job}),
   await this.query(db,'SELECT * FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job ORDER BY sth_Guid',{job})
  ];
  return rows;
 }
 async reopenPreview(job:string,role:string){
  if(!job||job.length>25||/[\x00-\x1f]/.test(job))fail('İş emri numarası geçersiz.');
  const status=await this.mikro.status(role),pool=await this.pool(role);
  try{const source=await this.reopenSource(pool,job);const ticket={id:randomUUID(),kind:'reopen',job,revision:status.settings.revision,expires:Date.now()+600000,fingerprint:digest(source)};
   await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));
   return {id:ticket.id,job,name:source.header.is_Ismi,warnings:['İş emri Kapalı durumundan Aktif durumuna alınır.','Üretim miktarları, malzeme planı, operasyonlar ve tamamlama fişleri korunur. Tamamlanmış operasyonlar sıfırlanmaz.']};
  }finally{await pool.close()}
 }
 async reopenConfirm(id:string,role:string,dryRun=false){
  const status=await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz yeniden aktifleştirme onayı.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));
  if(ticket.kind!=='reopen'||ticket.revision!==status.settings.revision||Date.now()>ticket.expires)fail('Onay geçersiz, süresi dolmuş veya Mikro hedefi değişmiş.');
  const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
   const source=await this.reopenSource(tx,ticket.job);if(digest(source)!==ticket.fingerprint)throw new ConflictException('İş emri veya bağlı kayıtlar değişti; yeniden kontrol edin.');
   await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+id+'-reopen-before.json',JSON.stringify(source));
   await this.query(tx,"UPDATE dbo.ISEMIRLERI SET is_EmriDurumu=1,is_KapanisTarihi=CONVERT(datetime,'18991230',112),is_lastup_date=GETDATE() WHERE is_Kod=@job AND is_EmriDurumu=2 AND is_iptal=0",{job:ticket.job});
   const after=(await this.query(tx,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=@job AND is_iptal=0',{job:ticket.job}))[0];
   if(!after||after.is_EmriDurumu!==1||after.is_KapanisTarihi.getUTCFullYear()!==1899)throw new ConflictException('Yeniden aktifleştirme doğrulanamadı.');
   const unchanged={...after,is_EmriDurumu:source.header.is_EmriDurumu,is_KapanisTarihi:source.header.is_KapanisTarihi,is_lastup_date:source.header.is_lastup_date};
   if(digest(unchanged)!==digest(source.header))throw new ConflictException('Beklenmeyen alan değişikliği; işlem geri alındı.');
   if(digest(await this.reopenRows(tx,ticket.job))!==digest(source.rows))throw new ConflictException('Bağlı üretim kayıtlarında beklenmeyen değişiklik; işlem geri alındı.');
   const result={job:ticket.job,status:1,message:'İş emri tekrar aktifleştirildi: '+ticket.job};
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true};}
   await tx.commit();open=false;await writeFile('.local/mikro-sql/audit/'+id+'-reopen-after.json',JSON.stringify({after,result}));return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close()}
 }
 private worker(id:string){const request=id.toUpperCase().replace(/[{}]/g,'');if(!/^[\da-f-]{36}$/i.test(request))fail('Geçersiz talep kimliği.');const worker=new RequestJobSqlService(this.mikro,this.data);worker.profile.request=request;return worker;}
 async preview(id:string,role:string,planningNote?:string,selections:MaterialSelection[]=[],revision?:string){await this.mikro.status(role);if(planningNote!==undefined&&(typeof planningNote!=='string'||planningNote.length>40))fail('Planlama notu en fazla 40 karakter olabilir.');const worker=this.worker(id);worker.planningNote=planningNote;worker.materialSelections=selections;worker.materialRevision=revision;return worker.runPreview(id,role)}
 async confirm(id:string,role:string,dryRun=false){await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));if(ticket.kind==='activate')fail('Aktifleştirme onayı bu işlemde kullanılamaz.');const worker=this.worker(ticket.requestId);worker.planningNote=ticket.planningNote;worker.materialSelections=ticket.materialSelections??[];worker.materialRevision=ticket.materialRevision;return worker.runConfirm(id,role,dryRun);}
 async activatePreview(requestId:string,role:string,planningNote?:string){await this.mikro.status(role);if(planningNote!==undefined&&(typeof planningNote!=='string'||planningNote.length>40))fail('Planlama notu en fazla 40 karakter olabilir.');const worker=this.worker(requestId);worker.planningNote=planningNote?.trim();return worker.activationPreview(role)}
 async activateConfirm(id:string,role:string,dryRun=false){await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));if(ticket.kind!=='activate')fail('Bu onay aktifleştirme için değil.');return this.worker(ticket.requestId).activationConfirm(ticket,role,dryRun);}
 async materialOptions(code:string,role:string){const pool=await this.pool(role);try{const recipes=await this.query(pool,'SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod=@code AND rec_iptal=0 ORDER BY rec_satirno',{code});const groups=recipeOptions(recipes);for(const g of groups)for(const o of g.options){const stock=(await this.query(pool,'SELECT sto_isim name,sto_birim1_ad unitName FROM dbo.STOKLAR WHERE sto_kod=@code AND sto_iptal=0',{code:o.code}))[0];Object.assign(o,{name:stock?.name??'',unitName:stock?.unitName??'',valid:!!stock&&o.unit===1&&Number.isFinite(o.perUnit)&&o.perUnit>0});}return {code,revision:digest(recipes),groups};}finally{await pool.close()}}
 async validateMaterials(code:string,role:string,selections:MaterialSelection[]=[],revision?:string){const data=await this.materialOptions(code,role);if(new Set(selections.map(s=>s.recipeId)).size!==selections.length)fail('Aynı reçete satırında birden fazla hammadde seçilemez.');if(data.groups.length&&revision!==data.revision)fail('Hammadde seçenekleri değişti veya güncel seçim yok; seçenekleri yenileyin.');for(const g of data.groups){const selected=selections.find(s=>s.recipeId===g.recipeId);if(!g.options.some(o=>o.option===selected?.option&&(o as any).valid))fail('Reçete satırı '+g.line+': Geçerli bir hammadde seçin.');}if(selections.some(s=>!data.groups.some(g=>g.recipeId===s.recipeId)))fail('Hammadde seçimi reçeteyle eşleşmiyor.');return data;}
 private async activationSource(db:any){
  const s:any=await this.source(db,this.profile.request);
  if(!s.existing||s.existing.length!==1)fail('Talebe bağlı tek bir planlanan iş emri bulunmalı.');
  const h=s.existing[0];
  if(h.is_Kod!==this.profile.job||h.is_ExternalProgramId!=='MCi:request:'+this.profile.request||h.is_kilitli||h.is_hidden||h.is_iptal||h.is_EmriDurumu!==0)fail('İş emri planlanan durumda değil veya kilitli.');
  await this.verify(db,s.t,s.existing);
  const materials=await this.query(db,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job ORDER BY upl_satirno',{job:this.profile.job});
  const routes=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_SatirNo',{job:this.profile.job});
  if(materials.some((m:any)=>m.upl_iptal||m.upl_kilitli)||routes.some((r:any)=>r.RtP_iptal||r.RtP_kilitli||r.Rtp_Kilitli_fl||r.RtP_Kapandi_fl||r.RtP_Basladi_fl||r.RtP_Bitti_fl||r.RtP_TamamlananMiktar!==0))fail('Malzeme veya rota planında işlem/kilit var.');
  const movement=await this.query(db,'SELECT TOP 1 OpT_Guid id FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job AND OpT_iptal=0 UNION ALL SELECT TOP 1 sth_Guid FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job AND sth_iptal=0',{job:this.profile.job});
  if(movement.length)fail('Planlanan iş emrinde gerçekleşme hareketi var; önce kayıtları kontrol edin.');
  const stockCheck=await checkProductionInputStock(q=>this.query(db,q),this.profile.product,Number(s.t.utl_miktari),this.profile.job,materials.filter((m:any)=>m.upl_uretim_tuket===0).map((m:any)=>({code:m.upl_kodu,quantity:Number(m.upl_miktar)})));
  return {request:s.t,header:h,materials,routes,stockCheck};
 }
 private async activationPreview(role:string){const pool=await this.pool(role);try{const source=await this.activationSource(pool);const ticket={id:randomUUID(),kind:'activate',requestId:this.profile.request,planningNote:this.planningNote,expires:Date.now()+600000,fingerprint:digest(source),summary:{job:this.profile.job,code:this.profile.product,planningNote:this.planningNote??source.header.is_Aciklama??'',quantity:source.request.utl_miktari,depot:source.request.utl_depo_no,operations:source.routes.map((r:any)=>({code:r.RtP_OperasyonKodu,seconds:r.RtP_PlanlananSure,setup:r.RtP_PlanlananSetupSuresi,center:r.RtP_PlanlananIsMerkezi})),warnings:source.routes.some((r:any)=>!r.RtP_PlanlananIsMerkezi)?['Rota planında iş merkezi boş olan operasyonlar var. Aktifleştirme bu eksikleri değiştirmez.']:[]}};await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));return ticket;}finally{await pool.close()}}
 private async activationConfirm(ticket:any,role:string,dryRun:boolean){const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;try{
  await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
  await new sql.Request(tx).query("DECLARE @r int EXEC @r=sys.sp_getapplock @Resource=N'MCi-request-plan',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000 IF @r<0 THROW 51000,'Planlama kilidi alinamadi',1");
  await this.identify(tx,this.profile.request);
  const existing=await this.query(tx,'SELECT is_EmriDurumu status,is_Emri_AktiflesmeTarihi activatedAt FROM dbo.ISEMIRLERI WITH(UPDLOCK,HOLDLOCK) WHERE is_Kod=@job AND is_Baglanti_uid=@id AND is_ExternalProgramId=@marker AND is_iptal=0',{job:this.profile.job,id:this.profile.request,marker:'MCi:request:'+this.profile.request});
  if(existing.length===1&&existing[0].status===1){await tx.rollback();open=false;return {job:this.profile.job,status:1,activatedAt:existing[0].activatedAt,message:'İş emri zaten aktif: '+this.profile.job};}
  const source=await this.activationSource(tx);
  if(Date.now()>ticket.expires||digest(source)!==ticket.fingerprint)throw new ConflictException('İş emri veya rota değişmiş; aktifleştirmeyi yeniden önizleyin.');
  await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+ticket.id+'-activate-before.json',JSON.stringify(source,null,2));
  await this.query(tx,'UPDATE dbo.ISEMIRLERI SET is_EmriDurumu=1,is_Emri_AktiflesmeTarihi=CONVERT(datetime,CONVERT(date,GETDATE())),is_lastup_date=GETDATE(),is_lastup_user=@user,is_Aciklama=@note WHERE is_Kod=@job AND is_EmriDurumu=0',{job:this.profile.job,user:source.header.is_OnaylayanKulNo,note:ticket.planningNote??source.header.is_Aciklama});
  const after=(await this.query(tx,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=@job',{job:this.profile.job}))[0];
  if(after.is_Aciklama!==(ticket.planningNote??source.header.is_Aciklama)||after.is_EmriDurumu!==1||after.is_Emri_AktiflesmeTarihi.getUTCFullYear()<2020)throw new ConflictException('Aktifleştirme doğrulanamadı.');
  const unchanged={...after,is_Aciklama:source.header.is_Aciklama,is_EmriDurumu:source.header.is_EmriDurumu,is_Emri_AktiflesmeTarihi:source.header.is_Emri_AktiflesmeTarihi,is_lastup_date:source.header.is_lastup_date,is_lastup_user:source.header.is_lastup_user};
  if(digest(unchanged)!==digest(source.header))throw new ConflictException('Beklenmeyen iş emri değişikliği; işlem geri alındı.');
  const materials=await this.query(tx,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job ORDER BY upl_satirno',{job:this.profile.job});
  const routes=await this.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_SatirNo',{job:this.profile.job});
  if(digest(materials)!==digest(source.materials)||digest(routes)!==digest(source.routes))throw new ConflictException('Aktifleştirme sırasında reçete/rota değişti; işlem geri alındı.');
  const result={job:this.profile.job,status:1,activatedAt:after.is_Emri_AktiflesmeTarihi,message:'İş emri aktifleştirildi: '+this.profile.job};
  if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true};}await tx.commit();open=false;return result;
 }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close()}}
 private async pool(role:string){await requireMikroOnline();
  const status=await this.mikro.status(role);
  if(status.settings.firmCode!=='SBACNC_TEST')fail('SQL işlemi yalnız SBACNC_TEST için kullanılabilir.');
  const c=JSON.parse(await readFile('.local/mikro-sql/settings.json','utf8'));
  if(c.server!=='192.168.1.184'||c.database!=='MikroDesktop_SBACNC_TEST')fail('SQL test hedefi değişmiş.');
  const p=spawnSync('pwsh.exe',['-NoProfile','-NonInteractive','-File','scripts/mikro-secrets.ps1','-Mode','Unprotect'],{input:c.cipher,encoding:'utf8',windowsHide:true,timeout:10000});
  if(p.status!==0)fail('SQL gizli bilgisi açılamadı.');
  const pool=await new sql.ConnectionPool({server:c.server,user:c.user,password:p.stdout.trimEnd(),database:c.database,options:{encrypt:true,trustServerCertificate:true},connectionTimeout:12000,requestTimeout:30000}).connect();
  const check=await pool.request().query('SELECT DB_NAME() name');
  if(check.recordset[0]?.name!==c.database){await pool.close();fail('SQL veritabanı doğrulanamadı.')}
  return pool;
 }
 private async query(db:any,text:string,params:Record<string,any>={}){const r=new sql.Request(db);for(const [k,v]of Object.entries(params))r.input(k,v);return (await r.query(text)).recordset;}
 private async identify(db:any,id:string){
  id=id.toUpperCase().replace(/[{}]/g,'');
  const requests=await this.query(db,'SELECT * FROM dbo.URETIM_TALEPLERI WITH (UPDLOCK,HOLDLOCK) WHERE utl_Guid=@id',{id});
  const t=requests[0];if(requests.length!==1||t.utl_iptal||t.utl_kilitli||t.utl_kapat_fl)fail('Talep bulunamadı, kapalı veya kilitli.');
  const linked=await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_BaglantiTipi=2 AND is_iptal=0',{id});
  // Existing codes are retained; new codes identify the request row, not a hardcoded pilot.
  const job=linked.length===1?linked[0].is_Kod:(t.utl_evrak_seri==='MCI'&&t.utl_satir_no===0&&t.utl_evrak_sira<10000000?'MCI'+String(t.utl_evrak_sira).padStart(7,'0')+' 0001':'MC'+digest(id).slice(0,22).toUpperCase());
  this.profile={request:id,product:t.utl_Stok_kodu,number:t.utl_evrak_sira,series:t.utl_evrak_seri,job};
  return {t,linked};
 }
 private async source(db:any,id:string){
  const {t,linked}=await this.identify(db,id);
  if(linked.length)return {existing:linked,t};
  if(Number(t.utl_planlanan_miktar)!==0||!Number.isInteger(t.utl_miktari)||t.utl_miktari<=0)fail('Talebin tamamı planlanmamış ve miktarı pozitif tam adet olmalı.');
  const product=(await this.query(db,'SELECT * FROM dbo.URUNLER WHERE uru_stok_kod=@code AND uru_iptal=0',{code:this.profile.product}))[0];
  if(!product||product.uru_masterrecete||product.uru_varsayilan_recete_cins!==0||product.uru_varsayilan_recete_tanim_kodu||product.uru_fasonsekli!==0)fail('Ürün tanıtımı bulunamadı veya master/alternatif/fason reçete için SQL eşlemesi gerekli.');
  const recipes=await this.query(db,'SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod=@code AND rec_iptal=0 ORDER BY rec_satirno',{code:this.profile.product});
  const routes=await this.query(db,'SELECT * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu=@code AND URt_iptal=0 ORDER BY URt_SatirNo',{code:this.profile.product});
  if(recipeOptions(recipes).length&&this.materialRevision!==digest(recipes))fail('Reçete değişti; hammadde seçeneklerini yenileyip yeniden seçin.');
  const effectiveRecipes=selectRecipeMaterials(recipes,this.materialSelections);
  const materialCards=[];
  for(let n=0;n<effectiveRecipes.length;n++){
   const original=recipes[n],chosen=effectiveRecipes[n];
   const cards=await this.query(db,'SELECT sto_kod,sto_birim1_ad FROM dbo.STOKLAR WHERE sto_iptal=0 AND (sto_kod=@main OR sto_kod=@chosen)',{main:original.rec_tuketim_kod,chosen:chosen.rec_tuketim_kod});
   const main=cards.find((c:any)=>c.sto_kod===original.rec_tuketim_kod),selected=cards.find((c:any)=>c.sto_kod===chosen.rec_tuketim_kod);
   if(!main||!selected)fail('Seçilen veya ana hammadde stok kartı bulunamadı: '+chosen.rec_tuketim_kod);
   if(String(main.sto_birim1_ad).trim().toUpperCase()!==String(selected.sto_birim1_ad).trim().toUpperCase())fail('Ana ve alternatif hammaddenin stok birimleri farklı; dönüşüm doğrulanmadan iş emri açılamaz.');
   materialCards.push(cards);
  }
  const recipeIssues=requestRecipeIssues(this.profile.product,effectiveRecipes);
  if(recipeIssues.length)fail(recipeIssues.join('\n'));
  if(!this.data)fail('Yerel görsel rota veritabanı bağlantısı bulunamadı.');
  const visualRows=await this.data!.query(`SELECT r.id,r.revision,r.stepsJson,r.updatedAt FROM ProductionRoute r LEFT JOIN ProductionCard c ON c.id=r.outputCardId LEFT JOIN Product p ON p.id=r.outputProductId WHERE ((c.code=@0 AND c.active=1) OR (p.code=@0 AND p.active=1))`,[this.profile.product]);
  if(visualRows.length!==1)fail(this.profile.product+': Tek bir kayıtlı görsel rota bulunmalı. Önce ürünün rotasını kaydedin.');
  const visualRoute=visualRows[0];
  const timedRoutes=applyVisualRouteTimes(this.profile.product,routes,JSON.parse(visualRoute.stepsJson),Number(t.utl_miktari));
  const routeIssues=requestRouteIssues(this.profile.product,timedRoutes);
  if(routeIssues.length)fail(routeIssues.join('\n'));
  const details=await this.query(db,'SELECT d.* FROM dbo.URETIM_OPERASYON_DETAYLARI d WHERE d.Opd_iptal=0 AND EXISTS(SELECT 1 FROM dbo.URUN_ROTALARI r WHERE r.URt_RotaUrunKodu=@code AND r.URt_iptal=0 AND r.URt_RotaIsMerkeziveSureTespitTipi=0 AND r.URt_OpKod=d.Opd_OpKodu)',{code:this.profile.product});
  const centers=await this.query(db,'SELECT IsM_Kodu,IsM_GrupKodu1,IsM_GrupKodu2,IsM_GrupKodu3,IsM_GrupKodu4,IsM_GrupKodu5 FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0');
  // Reuse only a matching native job of this exact product; never another product's business settings.
  const candidates=await this.query(db,'SELECT TOP 30 h.* FROM dbo.ISEMIRLERI h WHERE h.is_iptal=0 AND EXISTS(SELECT 1 FROM dbo.URETIM_MALZEME_PLANLAMA m WHERE m.upl_isemri=h.is_Kod AND m.upl_iptal=0 AND m.upl_uretim_tuket=1 AND m.upl_kodu=@code) ORDER BY h.is_create_date DESC,h.is_Kod',{code:this.profile.product});
  let selected:any;
  for(const header of candidates){
   if(header.is_Fason_Fl||header.is_IsemriTipi!==0||(product.uru_Muhgrup_kodu&&product.uru_Muhgrup_kodu!==header.is_Muhgrup_kodu))continue;
   const materials=await this.query(db,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job AND upl_iptal=0 ORDER BY upl_uretim_tuket DESC,upl_satirno',{job:header.is_Kod});
   const plans=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job AND RtP_iptal=0 ORDER BY RtP_SatirNo',{job:header.is_Kod});
   const out=materials[0];if(materials.length!==recipes.length+1||!out||out.upl_uretim_tuket!==1||out.upl_kodu!==this.profile.product||out.upl_miktar<=0||plans.length!==routes.length)continue;
   if(materials.slice(1).some((m:any,n:number)=>{const r=recipes[n];return m.upl_uretim_tuket!==0||m.upl_kodu!==r.rec_tuketim_kod||m.upl_safhano!==r.rec_safha_no||Math.abs(m.upl_miktar/out.upl_miktar-r.rec_tuketim_miktar/r.rec_anamiktar)>1e-8||m.upl_PlanlamaTipi!==0||m.upl_fasoncukod||m.upl_sarfturu!==0||m.upl_hesap_tipi!==0}))continue;
   if(plans.some((p:any,n:number)=>{const r=routes[n];return p.RtP_UrunKodu!==this.profile.product||p.RtP_OperasyonKodu!==r.URt_OpKod||p.RtP_OperasyonSafhaNo!==r.URt_ID||p.RtP_SonrakiSafhaNo!==r.URt_BagliRotaID||p.RtP_PlanlananMiktar!==out.upl_miktar||p.RtP_PlanlananSetupSuresi!==0||(p.RtP_PlanlananIsMerkezi&&!centers.some((c:any)=>c.IsM_Kodu===p.RtP_PlanlananIsMerkezi))||p.RtP_PlanlananEnerji1!==r.URt_Enerji1_miktari||p.RtP_PlanlananEnerji2!==r.URt_Enerji2_miktari||p.Rtp_CikisPartiMiktari!==r.URt_CikisPartiMiktari||p.Rtp_CalisanSayisi!==r.URt_CalisanSayisi||p.Rtp_PlanlananKalipKodu!==r.URt_KalipKodu}))continue;
   selected={header,materials,plans};break;
  }
  if(!selected)fail(this.profile.product+': Güncel reçete ve operasyon yapısıyla eşleşen Mikro iş emri örneği bulunamadı. '+(details.length?'Operasyon detayından seçim gereken aşamalar: '+[...new Set(details.map((d:any)=>d.Opd_OpKodu))].join(', ')+'. ':'')+'SQL eşlemesi doğrulanmadan kayıt açılmadı.');
  const match=(await this.query(db,'SELECT TOP 1 * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_TabloId=5 AND se_Temin_TabloId=3 AND se_iptal=0 AND se_kayit_tipi=0 ORDER BY se_create_date DESC,se_Guid'))[0];
  if(!match)fail('Üretim talebi eşleme yapısı bulunamadı.');
  const depots=await this.query(db,'SELECT dep_no,dep_adi FROM dbo.DEPOLAR WHERE dep_iptal=0');
  if(!depots.some((d:any)=>d.dep_no===t.utl_depo_no)||selected.materials.slice(1).some((m:any)=>!depots.some((d:any)=>d.dep_no===m.upl_depno)))fail('Çıktı veya tüketim deposu bulunamadı.');
  const stockCheck=await checkProductionInputStock(q=>this.query(db,q),this.profile.product,Number(t.utl_miktari),'',effectiveRecipes.map((r:any)=>({code:r.rec_tuketim_kod,quantity:Number(t.utl_miktari)*r.rec_tuketim_miktar/r.rec_anamiktar})));
  return {t,product,recipes:effectiveRecipes,sourceRecipes:recipes,materialCards,routes:timedRoutes,sourceRoutes:routes,visualRoute,details,centers,...selected,match,depots,stockCheck};
 }
 private summary(s:any){return {requestId:this.profile.request,series:this.profile.series,number:this.profile.number,code:this.profile.product,quantity:s.t.utl_miktari,job:this.profile.job,depot:s.t.utl_depo_no,depotName:s.depots.find((d:any)=>d.dep_no===s.t.utl_depo_no)?.dep_adi,materials:s.recipes.map((r:any,n:number)=>({code:r.rec_tuketim_kod,quantity:s.t.utl_miktari*r.rec_tuketim_miktar/r.rec_anamiktar,depot:s.materials[n+1].upl_depno})),operations:s.routes.map((r:any)=>r.URt_OpKod),operationSeconds:s.routes.map((r:any)=>r.URt_SabitHazirlikSuresi+r.URt_DegiskenOperasyonSuresi*s.t.utl_miktari),accountingGroup:s.header.is_Muhgrup_kodu,warnings:['Süre kaynağı: uygulamada kaydedilmiş görsel rota (sürüm '+s.visualRoute.revision+'). Eski iş emri süreleri kullanılmaz.','İş merkezi/makine yerleşimi aynı ürünün kaynak Mikro iş emrinden korunur.','Tüketim depoları ve muhasebe ayarları aynı ürünün doğrulanan Mikro iş emrinden alınır: '+s.header.is_Kod,'İş merkezi boş olan operasyonlar kaynakta olduğu gibi korunur.','Yalnız seçilen talep satırı planlanır; alt ürünler için otomatik iş emri açılmaz. Aktifleştirme ayrıca onaylanır.']};}
 private async runPreview(id:string,role:string){const pool=await this.pool(role);try{const s:any=await this.source(pool,id);if(s.existing)return {existing:true,...await this.verify(pool,s.t,s.existing)};const ticket={id:randomUUID(),requestId:this.profile.request,materialSelections:this.materialSelections,materialRevision:this.materialRevision,planningNote:this.planningNote??String(s.t.utl_aciklama??''),fingerprint:digest(s),expires:Date.now()+600000,summary:{...this.summary(s),planningNote:this.planningNote??String(s.t.utl_aciklama??'')}};await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));return ticket;}finally{await pool.close()}}
 private fresh(row:any,prefix:string,user:number){const x={...row};for(const k of Object.keys(x)){const suffix=k.slice(prefix.length).toLowerCase();if(['guid'].includes(suffix))x[k]=randomUUID();else if(['create_user','lastup_user'].includes(suffix))x[k]=user;else if(['create_date','lastup_date'].includes(suffix))x[k]=this.sqlNow??fail('SQL sunucu zamanı okunmadı.');else if(['iptal','hidden','kilitli','degisti'].includes(suffix))x[k]=false;else if(['dbcno','specrecno','checksum','externalprogramtype'].includes(suffix))x[k]=0;else if(suffix==='hash')x[k]=typeof row[k]==='string'?'0':0;else if(['special1','special2','special3','mikrospecial1','mikrospecial2','mikrospecial3'].includes(suffix))x[k]='';else if(suffix==='externalprogramid')x[k]=('MCi:request:'+this.profile.request);else if(suffix==='menuno')x[k]='';}return x;}
 private async insert(db:any,table:string,row:any){if(!tables.includes(table))throw Error('Geçersiz tablo.');const cols=await this.query(db,'SELECT name,is_computed,is_identity FROM sys.columns WHERE object_id=OBJECT_ID(@table)',{table:'dbo.'+table});if(cols.some((c:any)=>c.is_computed||c.is_identity)||cols.length!==Object.keys(row).length||cols.some((c:any)=>!(c.name in row)))throw Error('Tablo şeması değişmiş.');const request=new sql.Request(db);const keys=Object.keys(row);keys.forEach((k,n)=>request.input('v'+n,row[k]));await request.query(`INSERT INTO dbo.[${table}] (${keys.map(k=>'['+k.replaceAll(']',']]')+']').join(',')}) VALUES (${keys.map((_,n)=>'@v'+n).join(',')})`);}
 private async verify(db:any,t:any,existing?:any[]){const jobs=existing??await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_BaglantiTipi=2 AND is_iptal=0',{id:this.profile.request});const j=jobs[0];if(jobs.length!==1||j.is_Kod!==this.profile.job||j.is_ExternalProgramId!==('MCi:request:'+this.profile.request)||j.is_EmriDurumu!==0)throw new ConflictException('Talebe bağlı başka iş emri var veya durum değişmiş; yeni kayıt açılmadı.');const m=await this.query(db,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job',{job:this.profile.job});const p=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job',{job:this.profile.job});const e=await this.query(db,'SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id AND se_iptal=0',{id:this.profile.request});const out=m.find((r:any)=>r.upl_uretim_tuket===1);if(m.length<2||!out||out.upl_kodu!==this.profile.product||out.upl_miktar!==t.utl_miktari||out.upl_depno!==t.utl_depo_no||m.filter((r:any)=>r.upl_uretim_tuket===1).length!==1||m.some((r:any)=>r.upl_miktar<=0)||!p.length||p.some((r:any)=>r.RtP_PlanlananMiktar!==t.utl_miktari||r.RtP_TamamlananMiktar!==0)||e.length!==1||e[0].se_Temin_uid!==out.upl_Guid||e[0].se_eslesen_miktar!==t.utl_miktari||t.utl_planlanan_miktar!==t.utl_miktari)throw new ConflictException('İş emri/malzeme/rota/talep eşlemesi doğrulanamadı.');return {job:this.profile.job,quantity:t.utl_miktari,status:0,message:'Planlanan iş emri oluşturuldu: '+this.profile.job};}
 private async runConfirm(id:string,role:string,dryRun=false){
  if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));
  const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
   await new sql.Request(tx).query("DECLARE @r int EXEC @r=sys.sp_getapplock @Resource=N'MCi-request-plan',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000 IF @r<0 THROW 51000,'Planlama kilidi alinamadi',1");
   const s:any=await this.source(tx,ticket.requestId);
   if(s.existing){const result=await this.verify(tx,s.t,s.existing);await tx.rollback();open=false;return result;}
   if(Date.now()>ticket.expires||digest(s)!==ticket.fingerprint)throw new ConflictException('Talep veya kaynak kayıtları değişti; yeniden önizleyin.');
   if((await this.query(tx,'SELECT is_Kod FROM dbo.ISEMIRLERI WITH (UPDLOCK,HOLDLOCK) WHERE is_Kod=@job',{job:this.profile.job})).length)throw new ConflictException('İş emri numarası kullanılıyor.');
   await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+id+'-before.json',JSON.stringify(s,null,2));
   this.sqlNow=(await this.query(tx,'SELECT GETDATE() now'))[0].now;
   const t=s.t,q=t.utl_miktari,user=t.utl_create_user,empty=new Date('1899-12-31T00:00:00Z');
   const durations=s.routes.map((r:any)=>r.URt_SabitHazirlikSuresi+r.URt_DegiskenOperasyonSuresi*q);
   const start=new Date(t.utl_tarihi).getTime();const finish=new Date(start+durations.reduce((a:number,b:number)=>a+b,0)*1000);
   const h=this.fresh(s.header,'is_',user);
   Object.assign(h,{is_Kod:this.profile.job,is_Ismi:(this.profile.series+'-'+this.profile.number+' üretim talebi: '+this.profile.product).slice(0,40),is_BaslangicTarihi:this.sqlNow,is_KapanisTarihi:empty,is_Emri_AktiflesmeTarihi:empty,is_EmriDurumu:0,is_SiparisNo_Seri:this.profile.series,is_SiparisNo_Sira:this.profile.number,is_SipSatirno:t.utl_satir_no,is_SipBatchId:1,is_SipSafha:'',is_TipKodu:'',is_StatuKodu:'',is_BaglantiTipi:2,is_Baglanti_uid:this.profile.request,is_BagliOlduguIsemri:'',is_Emri_PlanBaslamaTarihi:t.utl_tarihi,is_Emri_PlanBitisTarihi:finish,is_KaynakPlanlamaTerminTarihi:t.utl_teslim_tarihi,is_OnaylayanKulNo:user,is_Onayli_fl:true,is_SorumlulukMerkezi:t.utl_Sor_Merk,is_ProjeKodu:t.utl_projekodu,is_Aciklama:this.planningNote??String(t.utl_aciklama??''),is_firmano:t.utl_firmano,is_subeno:t.utl_subeno});
   await this.insert(tx,'ISEMIRLERI',h);
   const mats=s.materials.map((r:any,n:number)=>{const x=this.fresh(r,'upl_',user);const consumption=n===0?0:q*s.recipes[n-1].rec_tuketim_miktar/s.recipes[n-1].rec_anamiktar;Object.assign(x,{upl_isemri:this.profile.job,upl_kodu:n===0?this.profile.product:s.recipes[n-1].rec_tuketim_kod,upl_miktar:n===0?q:consumption,upl_har_tarih:t.utl_teslim_tarihi,upl_depno:n===0?t.utl_depo_no:r.upl_depno,upl_uret_miktar:n===0?0:q,upl_sarfmiktari:consumption,upl_aciklama:n===0?'':this.profile.product+'-'+q,upl_parti_kod:'',upl_lotno:0,upl_rezervasyon_miktari:0,upl_rezerveden_teslim_edilen:0});return x;});
   for(const m of mats){await this.insert(tx,'URETIM_MALZEME_PLANLAMA',m);const stored=(await this.query(tx,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_Guid=@id',{id:m.upl_Guid}))[0];if(!sameRow(stored,m))throw new ConflictException('Malzeme kaydı kaynak planla uyuşmuyor.');}
   for(const [n,p] of s.plans.entries()){const x=this.fresh(p,'RtP_',user);Object.assign(x,{RtP_IsEmriKodu:this.profile.job,RtP_PlanlananMiktar:q,RtP_PlanlananSure:s.routes[n].URt_SabitHazirlikSuresi+s.routes[n].URt_DegiskenOperasyonSuresi*q,RtP_PlanlananSetupSuresi:0,RtP_TamamlananMiktar:0,RtP_TamamlananSure:0,RtP_TamamlananSetupSuresi:0,RtP_BozukMiktar:0,RtP_TuketilenEnerji1:0,RtP_TuketilenEnerji2:0,RtP_Kapandi_fl:false,Rtp_Kilitli_fl:false,Rtp_Is_Zamani_Belirli_fl:false,RtP_Basladi_fl:false,RtP_Setup_Bitti_fl:false,RtP_Bitti_fl:false,Rtp_PlanlananBaslamaTarihi:new Date(start+durations.slice(0,n).reduce((a:number,b:number)=>a+b,0)*1000),Rtp_PlanlananBitisTarihi:new Date(start+durations.slice(0,n+1).reduce((a:number,b:number)=>a+b,0)*1000)});await this.insert(tx,'URETIM_ROTA_PLANLARI',x);
    const stored=(await this.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:x.RtP_Guid}))[0];if(!sameRow(stored,x))throw new ConflictException('Rota kaydı kaynak planla uyuşmuyor.');}
   const e=this.fresh(s.match,'se_',user);Object.assign(e,{se_Talep_uid:this.profile.request,se_Temin_uid:mats[0].upl_Guid,se_eslesen_miktar:q,se_teslim_miktar:0,se_aciklama:'MCi '+this.profile.series+' '+this.profile.number});await this.insert(tx,'SIPARIS_ESLEME',e);
   await this.query(tx,'UPDATE dbo.URETIM_TALEPLERI SET utl_planlanan_miktar=@qty,utl_lastup_user=@user,utl_lastup_date=GETDATE() WHERE utl_Guid=@id AND utl_planlanan_miktar=0',{qty:q,user,id:this.profile.request});
   const result=await this.verify(tx,{...t,utl_planlanan_miktar:(await this.query(tx,'SELECT utl_planlanan_miktar planned FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:this.profile.request}))[0].planned});
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true,message:'SQL denemesi doğrulandı ve geri alındı.'};}
   await tx.commit();open=false;return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e;}finally{await pool.close()}
 }
}
