import {validateSqlTarget} from './planning-write-policy.js';
import {sharedMikroEnabled} from './shared-mikro.js';
import {initialMaterialStatuses,initialMaterialStatusesMatch} from './initial-material-status.js';
import {mikroSqlSettings} from './mikro-sql-settings.js';
import {jobOperationLocations} from './operation-location.js';
import {productionDepots} from './production-depots.js';
import {firstJobRecords,emptyJobRoutePlan} from './request-first-job.js';
import {planJobChanges,jobOperationTiming,requirePendingOperation,operationFrozen,planQuantityBounds,issuedMaterial,materialStatusPlanUpdates,type JobPlanEdit} from './work-order-plan-change.js';
import {readJobPlanSource} from './work-order-plan-source.js';
import {jobDeletionSource,deleteJobUserFields} from './work-order-delete.js';
import {visualRecipePlan} from './request-visual-plan.js';
import {applyVisualRouteTimes} from './visual-route-timing.js';
import {DataSource} from 'typeorm';
import {ProductionCard} from './production.entities.js';
import {ProductEntity} from './entities.js';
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
const tables=['ISEMIRLERI','URETIM_MALZEME_PLANLAMA','URETIM_ROTA_PLANLARI','SIPARIS_ESLEME','ISEMRI_MALZEME_DURUMLARI'];
@Injectable()
export class RequestJobSqlService {
 private profile:RequestProfile={request:'',product:'',number:0,series:'',job:''};
 private materialSelections:MaterialSelection[]=[];
 private materialRevision?:string;
 private sqlNow:Date|undefined;
 private planningNote:string|undefined;
 constructor(private readonly mikro:MikroApiService,@Optional() private readonly data?:DataSource){}
 private async centerChangeSource(db:any,job:string,routeId:string){
  const headers=await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=@job AND is_iptal=0',{job});const h=headers[0];
  if(headers.length!==1||![0,1].includes(Number(h.is_EmriDurumu))||h.is_kilitli)fail('İş emri kapalı, kilitli veya bulunamadı.');
  const rows=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id AND RtP_IsEmriKodu=@job AND RtP_iptal=0',{id:routeId,job});
  if(rows.length!==1)fail('İş emrine bağlı operasyon bulunamadı.');const row=rows[0];requirePendingOperation(row);
  if((await this.query(db,'SELECT TOP 1 OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_IsEmriKodu=@job AND (OpT_RotaPlan_uid=@id OR (OpT_OperasyonSafhaNo=@phase AND OpT_OperasyonKodu=@operation))',{job,id:routeId,phase:row.RtP_OperasyonSafhaNo,operation:row.RtP_OperasyonKodu})).length)fail('Bu operasyonda üretim fişi var; iş merkezi değiştirilemez.');
  const centers=await this.query(db,'SELECT IsM_Kodu code,IsM_Aciklama name,IsM_MakinaKodu machine FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0 ORDER BY IsM_Kodu');
  return {header:h,row,centers};
 }
 async centerChangeContext(job:string,routeId:string,role:string){const pool=await this.pool(role);try{const s=await this.centerChangeSource(pool,job,routeId);return {job,routeId,operation:s.row.RtP_OperasyonKodu,current:s.row.RtP_PlanlananIsMerkezi,centers:s.centers}}finally{await pool.close()}}
 async centerChangePreview(job:string,routeId:string,center:string,role:string){const status=await this.mikro.status(role),pool=await this.pool(role);try{
  const source=await this.centerChangeSource(pool,job,routeId);if(!source.centers.some((c:any)=>c.code===center))fail('Aktif iş merkezi seçin.');if(source.row.RtP_PlanlananIsMerkezi===center)fail('İş merkezi değişmedi.');
  const ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,kind:'center-change',job,routeId,center,revision:status.settings.revision,expires:Date.now()+600000,fingerprint:digest(source)};
  await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));return ticket;
 }finally{await pool.close()}}
 async centerChangeConfirm(id:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'WorkOrderUpdate');const status=await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz iş merkezi onayı.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);if(ticket.kind!=='center-change'||ticket.revision!==status.settings.revision||Date.now()>ticket.expires)fail('İş merkezi kontrolü geçersiz veya süresi dolmuş.');
  const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
   const s=await this.centerChangeSource(tx,ticket.job,ticket.routeId);if(digest(s)!==ticket.fingerprint)throw new ConflictException('Operasyon değişti. İş merkezini yeniden seçin.');
   await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+id+'-center-before.json',JSON.stringify(s,null,2));
   await this.query(tx,'UPDATE dbo.URETIM_ROTA_PLANLARI SET RtP_PlanlananIsMerkezi=@center,RtP_lastup_date=GETDATE() WHERE RtP_Guid=@id',{center:ticket.center,id:ticket.routeId});
   const row=(await this.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:ticket.routeId}))[0];
   if(!sameRow({...row,RtP_lastup_date:s.row.RtP_lastup_date},{...s.row,RtP_PlanlananIsMerkezi:ticket.center}))throw new ConflictException('İş merkezi değişikliği doğrulanamadı.');
   const result={job:ticket.job,message:'Operasyonun iş merkezi güncellendi: '+ticket.center};
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true};}await tx.commit();open=false;return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close()}
 }
 private async planChangeSource(db:any,job:string){
  const source=await readJobPlanSource((q,p)=>this.query(db,q,p),job);
  const outputs=source.materials.filter((m:any)=>Number(m.upl_uretim_tuket)===1);
  if(outputs.length!==1)fail('Tek ürün çıktısı olan iş emri seçin.');
  if(!Number.isInteger(Number(outputs[0].upl_miktar))||Number(outputs[0].upl_miktar)<=0)fail('İş emrinin planlanan adedi pozitif tam sayı olmalı.');
  const stock=(await this.query(db,'SELECT sto_birim1_ad FROM dbo.STOKLAR WHERE sto_kod=@code AND sto_iptal=0',{code:outputs[0].upl_kodu}))[0];
  if(!stock||!/^(ADET|AD|PCS)$/i.test(String(stock.sto_birim1_ad).trim()))fail('İş emri adedi yalnız adet birimli ürünlerde düzenlenebilir.');
  const operationCards=await this.query(db,'SELECT Op_Kodu,Op_Aciklama FROM dbo.URETIM_OPERASYONLARI WHERE Op_iptal=0 ORDER BY Op_Kodu');
  const centers=await this.query(db,'SELECT IsM_Kodu,IsM_Aciklama FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0 ORDER BY IsM_Kodu');
  const productRoutes=await this.query(db,'SELECT * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu=@code AND URt_iptal=0 ORDER BY URt_SatirNo',{code:outputs[0].upl_kodu});
  const allRoutes=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job ORDER BY RtP_Guid',{job});
  return {...source,operationCards,centers,productRoutes,allRoutes};
 }
 async planChangeContext(job:string,role:string){const pool=await this.pool(role);try{
  const s=await this.planChangeSource(pool,job),out=s.materials.find((m:any)=>Number(m.upl_uretim_tuket)===1),quantity=Number(out.upl_miktar);
  return {job,code:out.upl_kodu,quantity,...planQuantityBounds(s),linkedRequest:!!s.request,operationCards:s.operationCards.map((o:any)=>({code:o.Op_Kodu,name:o.Op_Aciklama})),centers:s.centers.map((c:any)=>({code:c.IsM_Kodu,name:c.IsM_Aciklama})),operations:[...s.routes].sort((a:any,b:any)=>a.RtP_SatirNo-b.RtP_SatirNo).map((r:any)=>({id:r.RtP_Guid,code:r.RtP_OperasyonKodu,center:r.RtP_PlanlananIsMerkezi,frozen:operationFrozen(s,r),...jobOperationTiming(r,s.productRoutes,quantity)}))};
 }finally{await pool.close()}}
 private async planChanges(db:any,input:JobPlanEdit){const source=await this.planChangeSource(db,input.job),plan=planJobChanges(source,input);
  for(const removed of plan.removed){const r=source.routes.find((r:any)=>r.RtP_Guid===removed);requirePendingOperation(r);
   const references=await this.query(db,'SELECT TOP 1 OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job AND (OpT_RotaPlan_uid=@id OR (OpT_OperasyonSafhaNo=@phase AND OpT_OperasyonKodu=@operation))',{job:input.job,id:removed,phase:r.RtP_OperasyonSafhaNo,operation:r.RtP_OperasyonKodu});
   if(references.length)fail('Geçmiş üretim kaydı bulunan operasyon kaldırılamaz: '+r.RtP_OperasyonKodu);
  }
  const remainingInputs=new Map<string,number>();for(const m of plan.materials.filter((m:any)=>m.code!==plan.code))remainingInputs.set(m.code,(remainingInputs.get(m.code)??0)+m.quantity);
  const stockCheck=input.quantity>plan.oldQuantity?await checkProductionInputStock(q=>this.query(db,q),plan.code,input.quantity,input.job,[...remainingInputs].map(([code,quantity])=>({code,quantity:Math.max(0,quantity-issuedMaterial(source,code))})).filter(m=>m.quantity>0)):[];
  const statusUpdates=materialStatusPlanUpdates(source,plan);return {source,plan,stockCheck,statusUpdates};
 }
 async planChangePreview(input:JobPlanEdit,role:string){const status=await this.mikro.status(role),pool=await this.pool(role);try{
  const current=await this.planChanges(pool,input),ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,kind:'plan-change',input,revision:status.settings.revision,expires:Date.now()+600000,fingerprint:digest(current)};
  await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));
  return {id:ticket.id,...current.plan,linkedRequest:!!current.source.request,warnings:['Yalnız bu iş emrinin miktarı, malzeme ve operasyon planı güncellenir. Ana reçete ve ürün rotası değişmez.',...(current.source.request?['Bağlı talebin miktarı ve eşleşmesi de aynı adetle güncellenir.']:[]),'Malzeme miktarları mevcut tüketim oranlarıyla hesaplanır. Kaldırılan operasyonun tüketimi kalan uygun aşamaya aktarılır.']};
 }finally{await pool.close()}}
 async planChangeConfirm(id:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'WorkOrderUpdate');const status=await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz düzenleme onayı.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);
  if(ticket.kind!=='plan-change'||ticket.revision!==status.settings.revision||Date.now()>ticket.expires)fail('Düzenleme kontrolü geçersiz veya süresi dolmuş.');
  const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;await new sql.Request(tx).query("DECLARE @r int EXEC @r=sys.sp_getapplock @Resource=N'MCi-request-plan',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000 IF @r<0 THROW 51000,'Planlama kilidi alinamadi',1");
   const current=await this.planChanges(tx,ticket.input);if(digest(current)!==ticket.fingerprint)throw new ConflictException('İş emri değişti. Düzenlemeyi tekrar kontrol edin.');
   const {source:s,plan:p}=current;await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+id+'-plan-change-before.json',JSON.stringify({source:s,input:ticket.input,plan:p},null,2));
   this.sqlNow=(await this.query(tx,'SELECT GETDATE() now'))[0].now;
   const patch=async(table:string,prefix:string,row:any,values:any,force=false)=>{
    if(!force&&sameRow(row,values))return;
    const fields=Object.keys(values),params:any={id:row[prefix+'_Guid']};fields.forEach((k,n)=>params['v'+n]=values[k]);
    await this.query(tx,`UPDATE dbo.${table} SET ${fields.map((k,n)=>'['+k+']=@v'+n).join(',')},${prefix}_lastup_date=GETDATE() WHERE ${prefix}_Guid=@id`,params);
    const after=(await this.query(tx,`SELECT * FROM dbo.${table} WHERE ${prefix}_Guid=@id`,{id:params.id}))[0];
    if(!sameRow({...after,[prefix+'_lastup_date']:row[prefix+'_lastup_date']},{...row,...values}))throw new ConflictException('İş emri düzenlemesi doğrulanamadı; işlem geri alındı.');
   };
   for(const m of p.materials){const row=s.materials.find((r:any)=>r.upl_Guid===m.id);await patch('URETIM_MALZEME_PLANLAMA','upl',row,{upl_miktar:m.quantity,upl_sarfmiktari:m.sarf,upl_uret_miktar:m.productionQuantity,upl_safhano:m.phase});}
   for(const u of current.statusUpdates)await patch('ISEMRI_MALZEME_DURUMLARI','ish',u.row,u.values);
   // Native Mikro expects dense row numbers beginning at zero. Stage unique (job,line) keys first.
   const lineBase=Math.max(-1,...s.allRoutes.map((r:any)=>Number(r.RtP_SatirNo)))+1000;
   if(lineBase+s.allRoutes.length>2147483647)fail('Operasyon satır numarası sınırı aşıldı.');
   for(const [n,r] of s.allRoutes.entries())await patch('URETIM_ROTA_PLANLARI','RtP',r,{RtP_SatirNo:lineBase+n});
   for(const removed of p.removed){
    await this.query(tx,'DELETE FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id AND RtP_IsEmriKodu=@job',{id:removed,job:ticket.input.job});
    if((await this.query(tx,'SELECT RtP_Guid FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:removed})).length)throw new ConflictException('Kaldırılan operasyon Mikro’dan silinemedi; işlem geri alındı.');
   }
   let elapsed=0;const start=new Date(s.header.is_Emri_PlanBaslamaTarihi).getTime();
   for(const o of p.operations){if(o.frozen){const r=s.routes.find((r:any)=>r.RtP_Guid===o.id);await patch('URETIM_ROTA_PLANLARI','RtP',r,{RtP_SatirNo:o.line,RtP_SonrakiSafhaNo:o.next},true);elapsed=Math.max(elapsed,(new Date(r.Rtp_PlanlananBitisTarihi).getTime()-start)/1000);continue;}const values={RtP_SatirNo:o.line,RtP_OperasyonSafhaNo:o.phase,RtP_SonrakiSafhaNo:o.next,RtP_OperasyonKodu:o.code,RtP_PlanlananIsMerkezi:o.center,RtP_PlanlananMiktar:p.quantity,RtP_PlanlananSure:o.runSeconds*p.quantity,RtP_PlanlananSetupSuresi:o.setupSeconds,Rtp_PlanlananBaslamaTarihi:new Date(start+elapsed*1000),Rtp_PlanlananBitisTarihi:new Date(start+(elapsed+o.totalSeconds)*1000)};elapsed+=o.totalSeconds;
    if(o.id)await patch('URETIM_ROTA_PLANLARI','RtP',s.routes.find((r:any)=>r.RtP_Guid===o.id),values,true);
    else{const row={...this.fresh(emptyJobRoutePlan(),'RtP_',s.header.is_lastup_user),...values,RtP_IsEmriKodu:ticket.input.job,RtP_UrunKodu:p.code,RtP_ExternalProgramId:'MCi:job-edit:'+id};await this.insert(tx,'URETIM_ROTA_PLANLARI',row);const after=(await this.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:row.RtP_Guid}))[0];if(!sameRow(after,row))throw new ConflictException('Yeni operasyon doğrulanamadı.');}
   }
   await patch('ISEMIRLERI','is',s.header,{is_Emri_PlanBitisTarihi:new Date(start+elapsed*1000)});
   if(s.request&&p.quantity!==p.oldQuantity){await patch('URETIM_TALEPLERI','utl',s.request,{utl_miktari:p.quantity,utl_planlanan_miktar:p.quantity});await patch('SIPARIS_ESLEME','se',s.matches[0],{se_eslesen_miktar:p.quantity});}
   const afterHistory=await readJobPlanSource((q,p)=>this.query(tx,q,p),ticket.input.job);
   if(afterHistory.routes.length!==p.operations.length)throw new ConflictException('Operasyon sayısı düzenlenen planla eşleşmiyor; işlem geri alındı.');
   const stored=[...afterHistory.routes].sort((a:any,b:any)=>a.RtP_SatirNo-b.RtP_SatirNo),phases=new Set<number>(stored.map((r:any)=>Number(r.RtP_OperasyonSafhaNo)));
   if(stored.some((r:any,n:number)=>r.RtP_SatirNo!==n||r.RtP_OperasyonSafhaNo!==p.operations[n].phase||r.RtP_SonrakiSafhaNo!==(stored[n+1]?.RtP_OperasyonSafhaNo??0))||afterHistory.materials.some((m:any)=>Number(m.upl_safhano)>0&&!phases.has(Number(m.upl_safhano))))throw new ConflictException('Operasyon sırası, zinciri veya malzeme aşaması doğrulanamadı; işlem geri alındı.');
   if(digest(afterHistory.movements)!==digest(s.movements)||digest(afterHistory.receipts)!==digest(s.receipts)||digest(afterHistory.operationHistory)!==digest(s.operationHistory))throw new ConflictException('Geçmiş stok/üretim kayıtları değişti; düzenleme geri alındı.');
   const result={job:ticket.input.job,message:'İş emri adedi ve operasyon planı güncellendi: '+ticket.input.job};
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true};}await tx.commit();open=false;return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close()}
 }
 async deletePreview(job:string,role:string){
  if(!job||job.length>25||/[\x00-\x1f]/.test(job))fail('Geçersiz iş emri.');
  const status=await this.mikro.status(role),pool=await this.pool(role);
  try{const source=await jobDeletionSource((q,p)=>this.query(pool,q,p),job,true);
   const ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,kind:'delete',job,revision:status.settings.revision,expires:Date.now()+600000,fingerprint:digest(source)};
   await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));
   return {...ticket,name:source.header.is_Ismi,materials:source.materials.length,operations:source.routes.length,request:source.request?{series:source.request.utl_evrak_seri,number:source.request.utl_evrak_sira}:null,warnings:['İş emri, malzeme ve rota planı Mikro kayıtlarından kaldırılır. İşlem öncesi kayıtlar yedeklenir.',...(source.userFields.length?['İş emrine bağlı kullanıcı tanımlı alan kaydı da yedeklenerek silinir.']:[]),source.request?'Bağlı üretim talep fişi de silinir.':'Bu iş emrine bağlı üretim talep fişi yok.','Ürün kartı, ana reçete, ürün rotası ve stok miktarları değişmez.']};
  }finally{await pool.close()}
 }
 async deleteConfirm(id:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'WorkOrderDelete');
  const status=await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz silme onayı.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);
  if(ticket.kind!=='delete'||ticket.revision!==status.settings.revision||Date.now()>ticket.expires)fail('Silme kontrolünün süresi dolmuş veya hedef değişmiş.');
  const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;
  try{await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);open=true;
   await new sql.Request(tx).query("DECLARE @r int EXEC @r=sys.sp_getapplock @Resource=N'MCi-request-plan',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000 IF @r<0 THROW 51000,'Planlama kilidi alinamadi',1");
   const source=await jobDeletionSource((q,p)=>this.query(tx,q,p),ticket.job,true);
   if(digest(source)!==ticket.fingerprint)throw new ConflictException('İş emri veya bağlı kayıtlar değişti. Silmeyi yeniden kontrol edin.');
   await mkdir('.local/mikro-sql/audit',{recursive:true});await writeFile('.local/mikro-sql/audit/'+id+'-delete-before.json',JSON.stringify(source,null,2));
   for(const m of source.matches)await this.query(tx,'DELETE FROM dbo.SIPARIS_ESLEME WHERE se_Guid=@id',{id:m.se_Guid});
   await this.query(tx,'DELETE FROM dbo.ISEMRI_MALZEME_DURUMLARI WHERE ish_isemri=@job',{job:ticket.job});
   await this.query(tx,'DELETE FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job',{job:ticket.job});
   await this.query(tx,'DELETE FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job',{job:ticket.job});
   await deleteJobUserFields((q,p)=>this.query(tx,q,p),source);
   await this.query(tx,'DELETE FROM dbo.ISEMIRLERI WHERE is_Guid=@id',{id:source.header.is_Guid});
   if(source.request)await this.query(tx,'DELETE FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:source.request.utl_Guid});
   for(const [table,prefix,column] of [['ISEMIRLERI','is','is_Kod'],['URETIM_MALZEME_PLANLAMA','upl','upl_isemri'],['URETIM_ROTA_PLANLARI','RtP','RtP_IsEmriKodu'],['ISEMRI_MALZEME_DURUMLARI','ish','ish_isemri']])if((await this.query(tx,`SELECT TOP 1 ${prefix}_Guid FROM dbo.${table} WHERE ${column}=@job`,{job:ticket.job})).length)throw new ConflictException('Silme doğrulanamadı.');
   for(const m of source.matches)if((await this.query(tx,'SELECT se_Guid FROM dbo.SIPARIS_ESLEME WHERE se_Guid=@id',{id:m.se_Guid})).length)throw new ConflictException('Eşleme kaydının silinmesi doğrulanamadı.');
   if(source.request&&(await this.query(tx,'SELECT utl_Guid FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:source.request.utl_Guid})).length)throw new ConflictException('Talep fişinin silinmesi doğrulanamadı.');
   const result={job:ticket.job,message:'İş emri'+(source.request?' ve bağlı talep fişi':'')+' Mikro’dan silindi: '+ticket.job};
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true};}await tx.commit();open=false;return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e}finally{await pool.close()}
 }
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
  try{const source=await this.reopenSource(pool,job);const ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,kind:'reopen',job,revision:status.settings.revision,expires:Date.now()+600000,fingerprint:digest(source)};
   await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));
   return {id:ticket.id,job,name:source.header.is_Ismi,warnings:['İş emri Kapalı durumundan Aktif durumuna alınır.','Üretim miktarları, malzeme planı, operasyonlar ve tamamlama fişleri korunur. Tamamlanmış operasyonlar sıfırlanmaz.']};
  }finally{await pool.close()}
 }
 async reopenConfirm(id:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'WorkOrderUpdate');
  const status=await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz yeniden aktifleştirme onayı.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);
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
 async confirm(id:string,role:string,dryRun=false){await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);if(ticket.kind)fail('Bu onay iş emri oluşturmak için kullanılamaz.');const worker=this.worker(ticket.requestId);worker.planningNote=ticket.planningNote;worker.materialSelections=ticket.materialSelections??[];worker.materialRevision=ticket.materialRevision;return worker.runConfirm(id,role,dryRun);}
 async activatePreview(requestId:string,role:string,planningNote?:string){await this.mikro.status(role);if(planningNote!==undefined&&(typeof planningNote!=='string'||planningNote.length>40))fail('Planlama notu en fazla 40 karakter olabilir.');const worker=this.worker(requestId);worker.planningNote=planningNote?.trim();return worker.activationPreview(role)}
 async activateConfirm(id:string,role:string,dryRun=false){await this.mikro.status(role);if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);if(ticket.kind!=='activate')fail('Bu onay aktifleştirme için değil.');return this.worker(ticket.requestId).activationConfirm(ticket,role,dryRun);}
 async materialOptions(code:string,role:string){
  const readOptions=async(read:(query:string,code:string)=>Promise<any[]>)=>{const recipes=await read('SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod=@code AND rec_iptal=0 ORDER BY rec_satirno',code);const groups=recipeOptions(recipes);for(const g of groups)for(const o of g.options){const stock=(await read('SELECT sto_isim name,sto_birim1_ad unitName FROM dbo.STOKLAR WHERE sto_kod=@code AND sto_iptal=0',o.code))[0];Object.assign(o,{name:stock?.name??'',unitName:stock?.unitName??'',valid:!!stock&&o.unit===1&&Number.isFinite(o.perUnit)&&o.perUnit>0});}return {code,revision:digest(recipes),groups};};
  if(sharedMikroEnabled())return this.mikro.transferSession(role,undefined,c=>readOptions((q,value)=>c.read(q.replace('@code',"N'"+value.replaceAll("'","''")+"'"))));
  const pool=await this.pool(role);try{return await readOptions((q,value)=>this.query(pool,q,{code:value}))}finally{await pool.close()}
 }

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
 private async activationPreview(role:string){const pool=await this.pool(role);try{const source=await this.activationSource(pool);const ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,kind:'activate',requestId:this.profile.request,planningNote:this.planningNote,expires:Date.now()+600000,fingerprint:digest(source),summary:{job:this.profile.job,code:this.profile.product,planningNote:this.planningNote??source.header.is_Aciklama??'',quantity:source.request.utl_miktari,depot:source.request.utl_depo_no,operations:source.routes.map((r:any)=>({code:r.RtP_OperasyonKodu,seconds:r.RtP_PlanlananSure,setup:r.RtP_PlanlananSetupSuresi,center:r.RtP_PlanlananIsMerkezi})),warnings:source.routes.some((r:any)=>!r.RtP_PlanlananIsMerkezi)?['Rota planında iş merkezi boş olan operasyonlar var. Aktifleştirme bu eksikleri değiştirmez.']:[]}};await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));return ticket;}finally{await pool.close()}}
 private async activationConfirm(ticket:any,role:string,dryRun:boolean){await this.mikro.requireWrites(role,'WorkOrderActivate');const pool=await this.pool(role),tx=new sql.Transaction(pool);let open=false;try{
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
 async checkTransferConnection(role:string){const pool=await this.pool(role);try{const rows=await this.query(pool,"SELECT HAS_PERMS_BY_NAME(N'dbo.ISEMIRLERI',N'OBJECT',N'INSERT') canInsert,HAS_PERMS_BY_NAME(N'dbo.ISEMIRLERI',N'OBJECT',N'UPDATE') canUpdate");if(rows[0]?.canInsert!==1||rows[0]?.canUpdate!==1)fail('Test veritabanında iş emri yazma yetkisi yok.');return {database:'MikroDesktop_SBACNC_TEST',ready:true}}finally{await pool.close()}}
 private async pool(role:string){await requireMikroOnline();const status=await this.mikro.status(role);if(status.settings.firmCode!=='SBACNC_TEST')fail('SQL işlemi yalnız SBACNC_TEST için kullanılabilir.');const cfg=await mikroSqlSettings.status(role);validateSqlTarget((await this.mikro.writePolicy(role)).target,cfg.settings);return mikroSqlSettings.open(cfg.settings.revision);}
 private async query(db:any,text:string,params:Record<string,any>={}){const r=new sql.Request(db);for(const [k,v]of Object.entries(params))r.input(k,v);return (await r.query(text)).recordset;}
 private async identify(db:any,id:string){
  id=id.toUpperCase().replace(/[{}]/g,'');
  const requests=await this.query(db,'SELECT * FROM dbo.URETIM_TALEPLERI WITH (UPDLOCK,HOLDLOCK) WHERE utl_Guid=@id',{id});
  const t=requests[0];if(t&&this.data){const card=await this.data.manager.findOneBy(ProductionCard,{code:t.utl_Stok_kodu});if(card&&JSON.parse(card.dataJson).procurementType==='purchased')fail('İthal yarı mamulde üretim iş emri açılamaz. İTHAL SİPARİŞ GİRİLMESİ GEREKİYOR.');}if(requests.length!==1||t.utl_iptal||t.utl_kilitli||t.utl_kapat_fl)fail('Talep bulunamadı, kapalı veya kilitli.');
  const linked=await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_BaglantiTipi=2 AND is_iptal=0',{id});
  // Existing codes are retained; new codes identify the request row, not a hardcoded pilot.
  let job=linked.length===1?linked[0].is_Kod:(t.utl_evrak_seri==='MCI'&&t.utl_satir_no===0&&t.utl_evrak_sira<10000000?'MCI'+String(t.utl_evrak_sira).padStart(7,'0')+' 0001':'MC'+digest(id).slice(0,22).toUpperCase());
  if(!linked.length){const base=job;let suffix=1;while((await this.query(db,'SELECT TOP 1 is_Kod FROM dbo.ISEMIRLERI WHERE is_Kod=@job',{job})).length){if(++suffix>1000)fail('Boş iş emri numarası bulunamadı.');job=base.slice(0,20)+'-'+suffix;}}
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
  const operationParams=Object.fromEntries(timedRoutes.map((r:any,n:number)=>['operation'+n,r.URt_OpKod]));
  const details=await this.query(db,'SELECT d.* FROM dbo.URETIM_OPERASYON_DETAYLARI d WHERE d.Opd_iptal=0 AND d.Opd_OpKodu IN('+Object.keys(operationParams).map(k=>'@'+k).join(',')+') ORDER BY d.Opd_OpKodu,d.Opd_SatirNo',operationParams);
  const locationGroups=await this.query(db,'SELECT imgr_kod FROM dbo.ISMERKEZI_GRUPLARI WHERE imgr_iptal=0');
  const centers=await this.query(db,'SELECT IsM_Kodu,IsM_GrupKodu1,IsM_GrupKodu2,IsM_GrupKodu3,IsM_GrupKodu4,IsM_GrupKodu5 FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0');
  const groups=product.uru_Muhgrup_kodu?await this.query(db,'SELECT * FROM dbo.ISEMRI_MUHASEBE_GRUPLARI WHERE ismuh_kod=@code AND ismuh_iptal=0',{code:product.uru_Muhgrup_kodu}):[];
  const parameters=await this.query(db,'SELECT * FROM dbo.FIRMA_MALIYIL_URETIM_PARAMETRELERI WHERE fmu_sirano=@firm AND fmu_maliyil=YEAR(@date) AND fmu_iptal=0',{firm:t.utl_firmano,date:t.utl_tarihi});
  if(groups.length>1||parameters.length>1)fail('Üretim muhasebe tanımları tekil değil.');
  const planningSteps=jobOperationLocations(this.profile.product,Number(t.utl_miktari),JSON.parse(visualRoute.stepsJson),details,centers,locationGroups.map((g:any)=>g.imgr_kod));
  const defaults=firstJobRecords(product,t,groups[0],parameters[0]);
  const materials=[{...defaults.material,upl_uretim_tuket:1,upl_kodu:this.profile.product,upl_miktar:t.utl_miktari,upl_depno:t.utl_depo_no},...effectiveRecipes.map((r:any,n:number)=>({...defaults.material,upl_satirno:n+1,upl_kodu:r.rec_tuketim_kod,upl_depno:r.rec_depono,upl_urstokkod:this.profile.product,upl_safhano:r.rec_safha_no,upl_recete_cinsi:r.rec_tuketim_recete_cinsi,upl_recete_tanim_kodu:r.rec_tuketim_tanim_kodu}))];
  const selected=visualRecipePlan(this.profile.product,defaults.header,materials,[defaults.plan],effectiveRecipes,timedRoutes,planningSteps,centers);
  if(!selected)throw new BadRequestException('Güncel reçete ve rotadan standart üretim planı oluşturulamadı.');
  const match=defaults.match;
  const depots=productionDepots(await this.query(db,'SELECT dep_no,dep_adi FROM dbo.DEPOLAR WHERE dep_iptal=0'));
  if(!depots.some((d:any)=>d.dep_no===t.utl_depo_no)||selected.materials.slice(1).some((m:any)=>!depots.some((d:any)=>d.dep_no===m.upl_depno)))fail('Çıktı veya tüketim deposu bulunamadı.');
  const stockCheck=await checkProductionInputStock(q=>this.query(db,q),this.profile.product,Number(t.utl_miktari),'',effectiveRecipes.map((r:any)=>({code:r.rec_tuketim_kod,quantity:Number(t.utl_miktari)*r.rec_tuketim_miktar/r.rec_anamiktar})));
  return {t,product,recipes:effectiveRecipes,sourceRecipes:recipes,materialCards,routes:timedRoutes,sourceRoutes:routes,visualRoute,details,planningSteps,centers,locationGroups,accountingGroup:groups[0]??null,accountingParameters:parameters[0]??null,...selected,match,depots,stockCheck};
 }
 private summary(s:any){return {requestId:this.profile.request,series:this.profile.series,number:this.profile.number,code:this.profile.product,quantity:s.t.utl_miktari,job:this.profile.job,depot:s.t.utl_depo_no,depotName:s.depots.find((d:any)=>d.dep_no===s.t.utl_depo_no)?.dep_adi,materials:s.recipes.map((r:any,n:number)=>({code:r.rec_tuketim_kod,quantity:s.t.utl_miktari*r.rec_tuketim_miktar/r.rec_anamiktar,depot:s.materials[n+1].upl_depno})),operations:s.routes.map((r:any)=>r.URt_OpKod),operationLocations:s.planningSteps?.map((s:any)=>({operation:s.operationCode,type:s.workCenterType,code:s.workCenterCode,detailId:s.operationDetailId,detailLine:s.operationDetailLine,eligibleCenters:s.eligibleCenters})),operationSeconds:s.routes.map((r:any)=>r.URt_SabitHazirlikSuresi+r.URt_DegiskenOperasyonSuresi*s.t.utl_miktari),accountingGroup:s.header.is_Muhgrup_kodu,warnings:['Süre kaynağı: uygulamada kaydedilmiş görsel rota (sürüm '+s.visualRoute.revision+'). Eski iş emri süreleri kullanılmaz.','Operasyonlar, miktarlar ve süreler ürünün kayıtlı reçete/rotasından; merkez veya grup operasyon detaylarından alınır.','Tüketim depoları güncel reçeteden, muhasebe ayarları ürünün muhasebe grubundan veya firma/yıl üretim parametrelerinden alınır. Geçmiş iş emri gerekmez.','Grup tanımlı operasyonlarda makine ataması planlamada yapılır; grup bilgisi operasyon detayı bağlantısıyla korunur, rastgele makine seçilmez.','Yalnız seçilen talep satırı planlanır; alt ürünler için otomatik iş emri açılmaz. Aktifleştirme ayrıca onaylanır.']};}
 private async runPreview(id:string,role:string){const pool=await this.pool(role);try{const s:any=await this.source(pool,id);if(s.existing)return {existing:true,...await this.verify(pool,s.t,s.existing)};const ticket={id:randomUUID(),sqlRevision:pool.mciSqlRevision??0,requestId:this.profile.request,materialSelections:this.materialSelections,materialRevision:this.materialRevision,planningNote:this.planningNote??String(s.t.utl_aciklama??''),fingerprint:digest(s),expires:Date.now()+600000,summary:{...this.summary(s),planningNote:this.planningNote??String(s.t.utl_aciklama??'')}};await mkdir('.local/mikro-sql/approvals',{recursive:true});await writeFile('.local/mikro-sql/approvals/'+ticket.id+'.json',JSON.stringify(ticket));return ticket;}finally{await pool.close()}}
 private fresh(row:any,prefix:string,user:number){const x={...row};for(const k of Object.keys(x)){const suffix=k.slice(prefix.length).toLowerCase();if(['guid'].includes(suffix))x[k]=randomUUID();else if(['create_user','lastup_user'].includes(suffix))x[k]=user;else if(['create_date','lastup_date'].includes(suffix))x[k]=this.sqlNow??fail('SQL sunucu zamanı okunmadı.');else if(['iptal','hidden','kilitli','degisti'].includes(suffix))x[k]=false;else if(['dbcno','specrecno','checksum','externalprogramtype'].includes(suffix))x[k]=0;else if(suffix==='hash')x[k]=typeof row[k]==='string'?'0':0;else if(['special1','special2','special3','mikrospecial1','mikrospecial2','mikrospecial3'].includes(suffix))x[k]='';else if(suffix==='externalprogramid')x[k]=('MCi:request:'+this.profile.request);else if(suffix==='menuno')x[k]='';}return x;}
 private async insert(db:any,table:string,row:any){if(!tables.includes(table))throw Error('Geçersiz tablo.');const cols=await this.query(db,'SELECT name,is_computed,is_identity FROM sys.columns WHERE object_id=OBJECT_ID(@table)',{table:'dbo.'+table});if(cols.some((c:any)=>c.is_computed||c.is_identity)||cols.length!==Object.keys(row).length||cols.some((c:any)=>!(c.name in row)))throw Error('Tablo şeması değişmiş.');const request=new sql.Request(db);const keys=Object.keys(row);keys.forEach((k,n)=>request.input('v'+n,row[k]));await request.query(`INSERT INTO dbo.[${table}] (${keys.map(k=>'['+k.replaceAll(']',']]')+']').join(',')}) VALUES (${keys.map((_,n)=>'@v'+n).join(',')})`);}
 private async verify(db:any,t:any,existing?:any[],requireMaterialStatus=false){const jobs=existing??await this.query(db,'SELECT * FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_BaglantiTipi=2 AND is_iptal=0',{id:this.profile.request});const j=jobs[0];if(jobs.length!==1||j.is_Kod!==this.profile.job||j.is_ExternalProgramId!==('MCi:request:'+this.profile.request)||j.is_EmriDurumu!==0)throw new ConflictException('Talebe bağlı başka iş emri var veya durum değişmiş; yeni kayıt açılmadı.');const m=await this.query(db,'SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job',{job:this.profile.job});const p=await this.query(db,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job',{job:this.profile.job});const e=await this.query(db,'SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id AND se_iptal=0',{id:this.profile.request});const out=m.find((r:any)=>r.upl_uretim_tuket===1);if(m.length<2||!out||out.upl_kodu!==this.profile.product||out.upl_miktar!==t.utl_miktari||out.upl_depno!==t.utl_depo_no||m.filter((r:any)=>r.upl_uretim_tuket===1).length!==1||m.some((r:any)=>r.upl_miktar<=0)||!p.length||p.some((r:any)=>r.RtP_PlanlananMiktar!==t.utl_miktari||r.RtP_TamamlananMiktar!==0)||e.length!==1||e[0].se_Temin_uid!==out.upl_Guid||e[0].se_eslesen_miktar!==t.utl_miktari||t.utl_planlanan_miktar!==t.utl_miktari)throw new ConflictException('İş emri/malzeme/rota/talep eşlemesi doğrulanamadı.');if(requireMaterialStatus){const statuses=await this.query(db,'SELECT * FROM dbo.ISEMRI_MALZEME_DURUMLARI WHERE ish_isemri=@job',{job:this.profile.job});if(!initialMaterialStatusesMatch(m,this.profile.job,statuses))throw new ConflictException('İş emri malzeme durum kayıtları doğrulanamadı; işlem geri alındı.');}return {job:this.profile.job,quantity:t.utl_miktari,status:0,message:'Planlanan iş emri oluşturuldu: '+this.profile.job};}
 private async runConfirm(id:string,role:string,dryRun=false){await this.mikro.requireWrites(role,'WorkOrderCreate');
  if(!/^[\da-f-]{36}$/i.test(id))fail('Geçersiz onay.');
  const ticket=JSON.parse(await readFile('.local/mikro-sql/approvals/'+id+'.json','utf8'));await mikroSqlSettings.assertTicket(ticket,role);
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
   if((await this.query(tx,'SELECT ish_Guid FROM dbo.ISEMRI_MALZEME_DURUMLARI WITH(UPDLOCK,HOLDLOCK) WHERE ish_isemri=@job',{job:this.profile.job})).length)throw new ConflictException('Yeni iş emri kodunda mevcut malzeme durum kayıtları var; işlem geri alındı.');
   for(const planned of initialMaterialStatuses(mats,this.profile.job)){const row=this.fresh(planned,'ish_',user);await this.insert(tx,'ISEMRI_MALZEME_DURUMLARI',row);const stored=(await this.query(tx,'SELECT * FROM dbo.ISEMRI_MALZEME_DURUMLARI WHERE ish_Guid=@id',{id:row.ish_Guid}))[0];if(!sameRow(stored,row))throw new ConflictException('Malzeme durum kaydı doğrulanamadı; işlem geri alındı.');}
   for(const [n,p] of s.plans.entries()){const x=this.fresh(p,'RtP_',user);Object.assign(x,{RtP_IsEmriKodu:this.profile.job,RtP_PlanlananMiktar:q,RtP_PlanlananSure:s.routes[n].URt_SabitHazirlikSuresi+s.routes[n].URt_DegiskenOperasyonSuresi*q,RtP_PlanlananSetupSuresi:0,RtP_TamamlananMiktar:0,RtP_TamamlananSure:0,RtP_TamamlananSetupSuresi:0,RtP_BozukMiktar:0,RtP_TuketilenEnerji1:0,RtP_TuketilenEnerji2:0,RtP_Kapandi_fl:false,Rtp_Kilitli_fl:false,Rtp_Is_Zamani_Belirli_fl:false,RtP_Basladi_fl:false,RtP_Setup_Bitti_fl:false,RtP_Bitti_fl:false,Rtp_PlanlananBaslamaTarihi:new Date(start+durations.slice(0,n).reduce((a:number,b:number)=>a+b,0)*1000),Rtp_PlanlananBitisTarihi:new Date(start+durations.slice(0,n+1).reduce((a:number,b:number)=>a+b,0)*1000)});await this.insert(tx,'URETIM_ROTA_PLANLARI',x);
    const stored=(await this.query(tx,'SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_Guid=@id',{id:x.RtP_Guid}))[0];if(!sameRow(stored,x))throw new ConflictException('Rota kaydı kaynak planla uyuşmuyor.');}
   const e=this.fresh(s.match,'se_',user);Object.assign(e,{se_Talep_uid:this.profile.request,se_Temin_uid:mats[0].upl_Guid,se_eslesen_miktar:q,se_teslim_miktar:0,se_aciklama:'MCi '+this.profile.series+' '+this.profile.number});await this.insert(tx,'SIPARIS_ESLEME',e);
   await this.query(tx,'UPDATE dbo.URETIM_TALEPLERI SET utl_planlanan_miktar=@qty,utl_lastup_user=@user,utl_lastup_date=GETDATE() WHERE utl_Guid=@id AND utl_planlanan_miktar=0',{qty:q,user,id:this.profile.request});
   const result=await this.verify(tx,{...t,utl_planlanan_miktar:(await this.query(tx,'SELECT utl_planlanan_miktar planned FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:this.profile.request}))[0].planned},undefined,true);
   if(dryRun){await tx.rollback();open=false;return {...result,dryRun:true,message:'SQL denemesi doğrulandı ve geri alındı.'};}
   await tx.commit();open=false;return result;
  }catch(e){if(open)try{await tx.rollback()}catch{}throw e;}finally{await pool.close()}
 }
}
