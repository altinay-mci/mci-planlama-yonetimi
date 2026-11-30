import {recoveryPreview,recoveryConfirm} from './operation-recovery.js';
import {postOperation,pendingOperations,assertNoPendingOperation} from './operation-posting.js';
import {workOrderPdf,defaultForm,type FormKind} from './work-order-pdf.js';
import {BadRequestException,ConflictException,Injectable} from '@nestjs/common';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {MikroApiService} from './mikro-api.service.js';
import {PlanningService} from './planning.service.js';
const sql=(v:string)=>"N'"+v.replace(/'/g,"''")+"'";
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const positive=(v:number)=>{if(!Number.isInteger(v)||v<=0||v>1e8)throw new BadRequestException('İş emri miktarı pozitif tam sayı olmalı.');};
type Client={revision:number;read:(s:string)=>Promise<any[]>;call:(m:string,p:Record<string,unknown>)=>Promise<any>};
type Ticket={id:string;kind:'open'|'close';code?:string;job?:string;quantity:number;revision:number;expires:number;status:string;fingerprint:string;quantities?:Record<string,number>;warnings:string[];completion?:any;result?:any};
@Injectable()
export class PlanningJobsService{
 private busy=false;
 private readonly file='.local/planning/job-approvals.json';
 constructor(private readonly mikro:MikroApiService,private readonly planning:PlanningService){}
 private async tickets():Promise<Ticket[]>{try{return JSON.parse(await readFile(this.file,'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e}}
 private async save(t:Ticket[]){await mkdir('.local/planning',{recursive:true});await writeFile(this.file+'.tmp',JSON.stringify(t,null,2));await rename(this.file+'.tmp',this.file)}
 private async exclusive<T>(fn:()=>Promise<T>){if(this.busy)throw new ConflictException('Başka bir iş emri işlemi sürüyor.');this.busy=true;try{return await fn()}finally{this.busy=false}}
 private async rows(c:Client){return c.read(`SELECT i.is_Kod job,i.is_Ismi name,i.is_EmriDurumu status,i.is_Emri_PlanBitisTarihi due,u.upl_kodu code,SUM(u.upl_miktar) quantity,COALESCE((SELECT SUM(CASE WHEN h.sth_tip=0 THEN h.sth_miktar ELSE -h.sth_miktar END) FROM dbo.STOK_HAREKETLERI h WHERE h.sth_iptal=0 AND h.sth_cins=7 AND h.sth_isemri_gider_kodu=i.is_Kod AND h.sth_stok_kod=u.upl_kodu AND h.sth_tarih<=GETDATE()),0) completed FROM dbo.ISEMIRLERI i JOIN dbo.URETIM_MALZEME_PLANLAMA u ON u.upl_isemri=i.is_Kod AND u.upl_iptal=0 AND u.upl_uretim_tuket=1 WHERE i.is_iptal=0 AND EXISTS(SELECT 1 FROM dbo.STOKLAR s WHERE s.sto_kod=u.upl_kodu AND s.sto_iptal=0 AND s.sto_cins IN (3,4)) GROUP BY i.is_Kod,i.is_Ismi,i.is_EmriDurumu,i.is_Emri_PlanBitisTarihi,u.upl_kodu ORDER BY i.is_Kod DESC`)}
 async list(role:string){return this.mikro.transferSession(role,undefined,async c=>(await this.rows(c)).map(j=>({...j,status:Number(j.status),quantity:Number(j.quantity),completed:Number(j.completed)})))}
 private async definitions(c:Client,code:string){const k=sql(code);const definitions=await c.read(`SELECT * FROM dbo.URUNLER WHERE uru_stok_kod=${k} AND uru_iptal=0`);const recipes=await c.read(`SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod=${k} AND rec_iptal=0 AND rec_anatipi=0 AND rec_cinsi=0 AND rec_tanimkod=N'' ORDER BY rec_Guid`);const routes=await c.read(`SELECT * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu=${k} AND URt_iptal=0 AND URt_cinsi=0 ORDER BY URt_Guid`);if(!definitions.length||!recipes.length||!routes.length)throw new BadRequestException('Mikro ürün tanıtım kartı, asıl reçetesi ve rotası tamamlanmalı.');return {definitions,recipes,routes}}
 private async calculated(code:string,quantity:number,quantities:Record<string,number>,role:string){positive(quantity);await this.planning.refresh(role);const plan=await this.planning.calculate({...quantities,[code]:quantity},role);const row=plan.rows.find(r=>r.code===code);if(!row||row.stage==='raw'||row.issues.length||row.net<=0)throw new BadRequestException('Bu ürün için geçerli yeni üretim ihtiyacı bulunamadı. Verileri yeniden kontrol edin.');return {row,fingerprint:hash({policy:plan.policy,rows:plan.rows,orders:plan.orders}),warnings:[...(quantity<row.net?[`Net ihtiyaç ${row.net}; ${row.net-quantity} adet karşılanmayacak.`]:[]),...(quantity<row.minimum?[`Minimum ${row.minimum}; onay miktarı minimumun altında.`]:[]),...(quantity>row.net?[`${quantity-row.net} adet ihtiyaç fazlası üretilecek.`]:[])]}}
 async preview(code:string,quantity:number,quantities:Record<string,number>,role:string){await this.mikro.status(role);throw new BadRequestException('Doğrudan iş emri açma kapatıldı. Önce üretim talep fişi oluşturun.');}
 private rejectLegacy(kind:string){if(kind==='open')throw new BadRequestException('Eski doğrudan iş emri onayı kullanılamaz. Üretim talep fişi akışını kullanın.');}
 private async closeSource(c:Client,job:string){const records=await c.read(`SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=${sql(job)} AND is_iptal=0`);if(records.length!==1||Number(records[0].is_EmriDurumu)===2)throw new BadRequestException('İş emri bulunamadı veya zaten kapalı.');const products=(await this.rows(c)).filter(r=>r.job===job);const operations=await c.read(`SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=${sql(job)} AND RtP_iptal=0 ORDER BY RtP_Guid`);return {record:records[0],products,operations}}
 private async completion(c:Client,source:any,quantity:number){
  if(!Number.isInteger(quantity)||quantity<0||quantity>1e8)throw new BadRequestException('Gerçekleşen toplam adet sıfır veya pozitif tam sayı olmalı.');
  if(source.products.length!==1)throw new BadRequestException('Birden fazla çıktılı iş emrini Mikro üzerinden kapatın.');
  const product=source.products[0],done=Number(product.completed);if(quantity<done)throw new BadRequestException('Gerçekleşen toplam, mevcut stok girişinden az olamaz. Düzeltme fişi gerekir.');
  const stock=await c.read(`SELECT sto_birim1_ad unit FROM dbo.STOKLAR WHERE sto_kod=${sql(product.code)}`);if(!/^(ADET|AD|PCS)$/i.test(stock[0]?.unit?.trim()??''))throw new BadRequestException('Üretim birimi adet olarak doğrulanamadı.');
  const delta=quantity-done;if(!delta)return {code:product.code,previous:done,delta:0};
  const ops=await c.read('SELECT Op_Kodu code,Op_UrunGirisOlustur stockEntry FROM dbo.URETIM_OPERASYONLARI WHERE Op_iptal=0');
  const terminal=source.operations.filter((r:any)=>r.RtP_UrunKodu===product.code&&Number(r.RtP_SonrakiSafhaNo)===0&&ops.some(o=>o.code===r.RtP_OperasyonKodu&&Number(o.stockEntry)===1));
  if(terminal.length!==1)throw new BadRequestException('Stok girişi oluşturan son operasyon tekil olarak doğrulanamadı. Mikro rota planını kontrol edin.');
  const route=terminal[0];if(!route.RtP_PlanlananIsMerkezi)throw new BadRequestException('Son operasyonun iş merkezi eksik.');
  if(Number(route.RtP_TamamlananMiktar)!==done)throw new BadRequestException('Son operasyon tamamlanan miktarı ile stok girişi farklı; önce Mikro kayıtlarını uzlaştırın.');
  if(source.operations.some((r:any)=>r.RtP_UrunKodu===product.code&&r.RtP_Guid!==route.RtP_Guid&&Number(r.RtP_TamamlananMiktar)<quantity))throw new BadRequestException('Önceki operasyonların tamamlama bildirimleri bu miktarı karşılamıyor. Önce ilgili operasyon fişlerini tamamlayın.');
  return {code:product.code,previous:done,delta,routeId:route.RtP_Guid,phase:route.RtP_OperasyonSafhaNo,operation:route.RtP_OperasyonKodu,center:route.RtP_PlanlananIsMerkezi};
 }
 async closePreview(job:string,quantity:number|undefined,role:string){await this.mikro.status(role);return this.exclusive(async()=>{
  await assertNoPendingOperation(job);
  const source=await this.mikro.transferSession(role,undefined,async c=>{const data=await this.closeSource(c,job);const actual=quantity??Number(data.products[0]?.completed);return {revision:c.revision,data,quantity:actual,completion:await this.completion(c,data,actual)}});
  const ticket:Ticket={id:randomUUID(),kind:'close',job,quantity:source.quantity,revision:source.revision,expires:Date.now()+600000,status:'pending',fingerprint:hash({revision:source.revision,data:source.data,completion:source.completion}),completion:source.completion,warnings:[`Mikro'da kayıtlı üretim: ${source.completion.previous}; yeni bildirilecek: ${source.completion.delta}.`,...(source.quantity<Number(source.data.products[0].quantity)?['Planlanan miktarın altında kapatılacak.']:[])]};
  const ts=await this.tickets();
  for(const previous of ts.filter(t=>t.job===job&&t.status==='uncertain')){
   // A close-only retry is safe only after a fresh read proves the exact source
   // is unchanged and still open. Production notifications are never retried here.
   if(previous.kind==='close'&&previous.completion?.delta===0&&source.completion.delta===0&&previous.fingerprint===ticket.fingerprint){previous.status='reconciled-not-closed';previous.result={message:'Güncel Mikro kaydı açık ve değişmemiş olarak doğrulandı; yeni kapatma onayı hazırlanabilir.'};}
  }
  if(ts.some(t=>t.job===job&&['sending','uncertain'].includes(t.status)))throw new ConflictException('Önceki bildirimin sonucu belirsiz; Mikro kayıtlarını kontrol edin.');ts.push(ticket);await this.save(ts);return ticket;
 })}
 async confirm(id:string,role:string){await this.mikro.status(role);return this.exclusive(async()=>{const tickets=await this.tickets(),t=tickets.find(t=>t.id===id);if(!t)throw new BadRequestException('Onay bulunamadı.');this.rejectLegacy(t.kind);if(t.status==='done')return t.result;if(t.status!=='pending'||Date.now()>t.expires)throw new ConflictException('Onay kullanılmış veya süresi dolmuş. Yeniden inceleyin.');let plan:any;if(t.kind==='open')plan=await this.calculated(t.code!,t.quantity,t.quantities??{},role);
  return this.mikro.transferSession(role,t.revision,async c=>{
   if(t.job)await assertNoPendingOperation(t.job);
   const source=t.kind==='open'?await this.definitions(c,t.code!):await this.closeSource(c,t.job!);
   const completion=t.kind==='close'?await this.completion(c,source,t.quantity):null;
   if(hash(t.kind==='open'?[plan.fingerprint,source]:{revision:c.revision,data:source,completion})!==t.fingerprint)throw new ConflictException('Kaynak veya ihtiyaçlar değişti. Yeniden önizleyin.');
   const before=t.kind==='open'?await c.read('SELECT is_Kod job FROM dbo.ISEMIRLERI'):[];
   await this.mikro.requireWrites(role,'WorkOrderUpdate',...((completion?.delta??0)>0?['OperationReport' as const]:[]));
   t.status='sending';await this.save(tickets);
   try{
    if(t.kind==='open'){
     await c.call('UretimIsEmriOlusturV2',{satirlar:[{urun_kodu:t.code,uretilecek_miktar:t.quantity}]});
     const after=await this.rows(c),old=new Set(before.map(j=>j.job));const created=after.filter(j=>!old.has(j.job));const matching=created.filter(j=>j.code===t.code&&Number(j.quantity)===t.quantity);
     if(matching.length!==1||new Set(created.map(j=>j.job)).size!==1)throw new ConflictException('Yeni iş emri tekil olarak doğrulanamadı. Mikro kayıtları kontrol edilmeli; tekrar göndermeyin.');
     t.result={message:'Mikro iş emri oluşturuldu: '+matching[0].job,job:matching[0].job};
    }else{
     const record=(source as any).record;
     if(completion!.delta>0){
      await postOperation(c,{id:t.id,job:t.job!,routeId:completion!.routeId,quantity:completion!.delta});
      const slips=await c.read(`SELECT OpT_TamamlananMiktar quantity FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_IsEmriKodu=${sql(t.job!)} AND OpT_UrunKodu=${sql(completion!.code)} AND Opt_aciklama=${sql('MCi '+t.id)}`);
      const output=(await this.rows(c)).find(j=>j.job===t.job&&j.code===completion!.code);
      if(slips.length!==1||Number(slips[0].quantity)!==completion!.delta||Number(output?.completed)!==t.quantity)throw new ConflictException('Üretim fişi/stok girişi doğrulanamadı; iş emri kapatılmadı. Tekrar bildirmeden Mikro kayıtlarını kontrol edin.');
     }
     const guid=String(record.is_Guid??'').replace(/^\{([0-9a-f-]+)\}$/i,'$1');
     if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(guid))throw new BadRequestException('İş emri kayıt kimliği doğrulanamadı.');
     await c.call('KayitKaydetV2',{Tablo:[{No:'60',KayitTipi:'1'}],Kayit:[{is_Guid:guid,is_EmriDurumu:2,is_KapanisTarihi:new Date().toISOString()}]});
     const check=await c.read(`SELECT is_EmriDurumu status FROM dbo.ISEMIRLERI WHERE is_Kod=${sql(t.job!)} AND is_iptal=0`);if(check.length!==1||Number(check[0].status)!==2)throw new ConflictException('Kapatma sonucu doğrulanamadı.');
     t.result={message:'İş emri kapatıldı: '+t.job,job:t.job};
    }
    t.status='done';await this.save(tickets);return t.result;
   }catch(e){t.status='uncertain';await this.save(tickets);throw e}
  });

 })}
 async recoveries(job:string,role:string){await this.mikro.status(role);return (await pendingOperations(job)).map(t=>({id:t.input.id,job:t.input.job,quantity:t.input.quantity,state:t.state}));}
 async recoveryPreview(id:string,role:string){await this.mikro.requireWrites(role,'OperationReport');return this.mikro.transferSession(role,undefined,c=>recoveryPreview(c,id));}
 async recoveryConfirm(id:string,fingerprint:string,role:string){await this.mikro.requireWrites(role,'OperationReport');return this.exclusive(async()=>{const result=await this.mikro.transferSession(role,undefined,c=>recoveryConfirm(c,id,fingerprint),id);const ts=await this.tickets();const old=ts.find(t=>t.id===id&&['sending','uncertain'].includes(t.status));if(old){old.status='reconciled';old.result={message:'Üretim bildirimi uzlaştırıldı. Kapatmayı yeniden önizleyin.'};await this.save(ts);}return {...result,message:'Bildirim uzlaştırıldı. İş emrini kapatmak için güncel kapatma kontrolünü çalıştırın.'};});}
 async pdf(job:string,kind:FormKind|undefined,role:string){const data=await this.form(job,role);const selected=kind??defaultForm(data);const buffer=await workOrderPdf(data,selected);return {filename:'MCi-'+job.replace(/[^a-z0-9-]/gi,'_')+'-'+selected+'.pdf',base64:buffer.toString('base64')};}
 async form(job:string,role:string){return this.mikro.transferSession(role,undefined,async c=>{const jobs=(await this.rows(c)).filter(j=>j.job===job);if(!jobs.length)throw new BadRequestException('İş emri bulunamadı.');const materials=await c.read(`SELECT u.upl_Guid id,u.upl_kodu code,s.sto_isim name,s.sto_cins stockKind,s.sto_kisa_ismi orderCode,s.sto_birim1_ad unit,u.upl_miktar quantity,u.upl_uretim_tuket kind FROM dbo.URETIM_MALZEME_PLANLAMA u LEFT JOIN dbo.STOKLAR s ON s.sto_kod=u.upl_kodu WHERE u.upl_iptal=0 AND u.upl_isemri=${sql(job)} ORDER BY u.upl_uretim_tuket DESC,u.upl_kodu`);const operations=await c.read(`SELECT r.RtP_UrunKodu code,r.RtP_OperasyonSafhaNo phase,r.RtP_OperasyonKodu operation,o.Op_Aciklama operationName,r.RtP_PlanlananIsMerkezi center,m.IsM_Aciklama centerName,m.IsM_MakinaKodu machine,CASE WHEN d.Opd_ismerkezi_tipi=1 THEN d.Opd_IsmerkeziorGrupKod ELSE NULL END workCenterGroup,g.imgr_isim workCenterGroupName,r.RtP_PlanlananMiktar quantity,r.RtP_PlanlananSetupSuresi setup,r.RtP_PlanlananSure duration FROM dbo.URETIM_ROTA_PLANLARI r LEFT JOIN dbo.URETIM_OPERASYONLARI o ON o.Op_Kodu=r.RtP_OperasyonKodu AND o.Op_iptal=0 LEFT JOIN dbo.IS_MERKEZLERI m ON m.IsM_Kodu=r.RtP_PlanlananIsMerkezi AND m.IsM_iptal=0 LEFT JOIN dbo.URETIM_OPERASYON_DETAYLARI d ON d.Opd_OpKodu=r.RtP_OperasyonKodu AND d.Opd_SatirNo=r.RtP_OperasyonDetayPtr AND d.Opd_iptal=0 LEFT JOIN dbo.ISMERKEZI_GRUPLARI g ON g.imgr_kod=d.Opd_IsmerkeziorGrupKod AND d.Opd_ismerkezi_tipi=1 AND g.imgr_iptal=0 WHERE r.RtP_iptal=0 AND r.RtP_IsEmriKodu=${sql(job)} ORDER BY RtP_UrunKodu,RtP_OperasyonSafhaNo,RtP_SatirNo`);const header=(await c.read(`SELECT * FROM dbo.ISEMIRLERI WHERE is_iptal=0 AND is_Kod=${sql(job)}`))[0];const orders=await c.read(`SELECT DISTINCT s.sip_evrakno_seri series,s.sip_evrakno_sira number,s.sip_satirno line,s.sip_stok_kod orderProductCode,s.sip_tarih date,s.sip_miktar quantity,s.sip_musteri_kod customerCode,c.cari_unvan1 customer,${Array.from({length:10},(_,n)=>'e.egk_evracik'+(n+1)).join(',')} FROM dbo.SIPARIS_ESLEME x JOIN dbo.URETIM_MALZEME_PLANLAMA u ON u.upl_Guid=x.se_Temin_uid AND u.upl_iptal=0 JOIN dbo.SIPARISLER s ON s.sip_Guid=x.se_Talep_uid AND s.sip_iptal=0 LEFT JOIN dbo.CARI_HESAPLAR c ON c.cari_kod=s.sip_musteri_kod AND c.cari_iptal=0 LEFT JOIN dbo.EVRAK_ACIKLAMALARI e ON e.egk_dosyano=21 AND e.egk_iptal=0 AND e.egk_evr_ustkod=N'' AND e.egk_hareket_tip=s.sip_tip AND e.egk_evr_tip=s.sip_cins AND e.egk_evr_seri=s.sip_evrakno_seri AND e.egk_evr_sira=s.sip_evrakno_sira WHERE x.se_iptal=0 AND u.upl_isemri=${sql(job)}`);const notes=[...new Set(orders.map(o=>Array.from({length:10},(_,n)=>String(o['egk_evracik'+(n+1)]??'').trim()).filter(Boolean).join('\n')).filter(Boolean))].join('\n');return {job,firm:(await this.mikro.status(role)).settings.firmCode,readAt:new Date().toISOString(),jobs,materials,operations,header,orders,notes}})}
}
