import {orderTracking} from './order-tracking.js';
import {readTrackingOrders,TrackingOrdersCache} from './tracking-orders.js';
import {isImportedProduct} from './imported-production.js';
import {readMikroPurchasedCodes,applyImportedPlanning} from './planning-procurement.js';
import {productionActualSql,remainingWorkRows} from './planning-work-balances.js';
import {orderDocumentNotes} from './planning-order-notes.js';
import {openWorkOrderCounts} from './planning-open-jobs.js';
import {departureSelect,departureDetails} from './planning-departures.js';
import {sqlText} from './mikro-transfer.model.js';
import {semiToFinishedJobs,outsourcingCandidateJobs,stockStage} from './planning-outsourcing.js';
import {salesWhere,salesAmounts} from './planning-sales.js';
import {DataSource} from 'typeorm';
import {ProductEntity} from './entities.js';
import {ProductionCard} from './production.entities.js';
import {BadRequestException,ConflictException,Injectable,Optional} from '@nestjs/common';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {calculateRequirements,type PlanningItem,type PlanningOrder,type PlanningSupply} from '@mci/core';
import {MikroApiService} from './mikro-api.service.js';
type Policy={revision:number;minimums:Record<string,number>;blankMinimumStocks?:Record<string,number>;useMikroMinimum:boolean};
const number=(v:unknown)=>{const n=Number(v);if(!Number.isFinite(n))throw new BadRequestException('Kaynakta geçersiz sayısal veri var.');return n};
const date=(v:unknown)=>String(v??'').slice(0,10);
@Injectable()
export class PlanningService{
 constructor(private readonly mikro:MikroApiService,@Optional() private readonly data?:DataSource){}
 async purchasedCodes(includeSnapshot=true){const local=this.data?(await this.data.manager.find(ProductEntity)).filter(p=>isImportedProduct(JSON.parse(p.dataJson))).map(p=>p.code):[];const cards=this.data?await this.data.manager.find(ProductionCard):[];return new Set<string>([...local,...cards.filter(c=>JSON.parse(c.dataJson).procurementType==='purchased').map(c=>c.code),...(includeSnapshot?this.snapshot?.mikroPurchasedCodes??[]:[])])}
 async assertManufactured(code:string){if(this.snapshot&&applyImportedPlanning(this.snapshot.items,await this.purchasedCodes()).some(i=>i.code===code&&i.procurementType==='purchased'))throw new BadRequestException('Hazır alınan / ithal üründe üretim iş emri açılamaz. İTHAL SİPARİŞ GİRİLMESİ GEREKİYOR.');}
 private snapshot:any=null;private writing=false;private procurementUpgrade:Promise<void>|null=null;private procurementRetryAt=0;
 private async ensureProcurementMetadata(role:string){
  if(!this.snapshot||this.snapshot.procurementMetadataVersion===1)return;
  if(this.procurementUpgrade)return this.procurementUpgrade;
  if(Date.now()<this.procurementRetryAt)return;
  const snapshot=this.snapshot;this.procurementRetryAt=Date.now()+30000;
  this.procurementUpgrade=(async()=>{try{
   const codes=await this.mikro.transferSession(role,snapshot.settingsRevision,c=>readMikroPurchasedCodes(sql=>c.read(sql)));
   if(this.snapshot!==snapshot)return;
   const upgraded={...snapshot,mikroPurchasedCodes:codes,procurementMetadataVersion:1,procurementReadAt:new Date().toISOString()};
   await mkdir('.local/planning',{recursive:true});await writeFile('.local/planning/procurement-upgrade.tmp',JSON.stringify(upgraded));await rename('.local/planning/procurement-upgrade.tmp','.local/planning/snapshot.json');this.snapshot=upgraded;
  }catch{if(this.snapshot===snapshot){const warning='İthal ürün bilgisi Mikro’dan güncellenemedi. Son stok verileri korunuyor; bağlantı geldiğinde yenileyin.';snapshot.warnings=[...(snapshot.warnings??[]).filter((w:string)=>w!==warning),warning]}}
  finally{this.procurementUpgrade=null}})();return this.procurementUpgrade;
 }

 private trackingOrders=new TrackingOrdersCache();
 private trackingSource?:{base:any;orders:any[];snapshot:any};
 private resultCache=new WeakMap<object,{policy:string;value:ReturnType<PlanningService['buildResult']>}>();
 private trackingRefresh:Promise<unknown>|null=null;private trackingFailure=false;private trackingAttempt=0;
 async tracking(series:string,sequence:number,customer:string,role:string,scope:{firm:number;branch:number;kind:number;year?:number}){
  let data:any=await this.current(role);
  let ordersReadAt:string|undefined,orderWarning:string|undefined;
  const base=this.snapshot;
  if(base?.trackingVersion===2){
   try{
    const orders=await this.trackingOrders.get(base.settingsRevision,()=>this.mikro.transferSession(role,base.settingsRevision,c=>readTrackingOrders(c)));
    ordersReadAt=orders.readAt;
    if(this.trackingSource?.base!==base||this.trackingSource?.orders!==orders.orders)
     this.trackingSource={base,orders:orders.orders,snapshot:{...base,orders:orders.orders}};
    data=await this.result({},this.trackingSource!.snapshot);
   }catch{orderWarning='Sipariş değişiklikleri henüz doğrulanamadı; son kayıtlı bilgiler gösteriliyor.';}
  }
  const outdated=!data.loaded||this.snapshot?.trackingVersion!==2||Date.now()-Date.parse(data.readAt)>60000;
  if(outdated&&!this.trackingRefresh&&Date.now()-this.trackingAttempt>30000){
   this.trackingAttempt=Date.now();this.trackingFailure=false;
   this.trackingRefresh=this.refresh(role).catch(()=>{this.trackingFailure=true}).finally(()=>{this.trackingRefresh=null});
  }
  if(!data.loaded||this.snapshot?.trackingVersion!==2)return {loaded:false,refreshing:!!this.trackingRefresh,warning:this.trackingFailure?'Üretim verileri alınamadı. Yeniden deneyin.':null};
  return {...orderTracking(data,series,sequence,customer,{...scope,finishedOnly:true}),ordersReadAt,refreshing:!!this.trackingRefresh,stale:outdated,warning:orderWarning??(this.trackingFailure?'Güncelleme yapılamadı; son kayıtlı bilgiler gösteriliyor.':null)};
 }
 private async policy():Promise<Policy>{try{return JSON.parse(await readFile('.local/planning/policy.json','utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {revision:0,minimums:{},useMikroMinimum:true};throw e}}
 async settings(role:string){await this.mikro.status(role);return this.policy()}
 async savePolicy(value:Policy,role:string){await this.mikro.status(role);if(this.writing)throw new ConflictException('Ayar kaydı sürüyor.');this.writing=true;try{const old=await this.policy();if(old.revision!==value.revision)throw new ConflictException('Ayarlar değişti; yeniden yükleyin.');const next={...value,revision:value.revision+1};await mkdir('.local/planning',{recursive:true});await writeFile('.local/planning/policy.tmp',JSON.stringify(next));await rename('.local/planning/policy.tmp','.local/planning/policy.json');return next}finally{this.writing=false}}
 async current(role:string){const status=await this.mikro.status(role);if(!this.snapshot){try{const saved=JSON.parse(await readFile('.local/planning/snapshot.json','utf8'));if(saved.settingsRevision===status.settings.revision)this.snapshot=saved}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}}if(this.snapshot?.settingsRevision!==status.settings.revision)this.snapshot=null;await this.ensureProcurementMetadata(role);return this.snapshot?this.result():{loaded:false,policy:await this.policy()}}
 async calculate(quantities:Record<string,number>,role:string){await this.mikro.status(role);if(!this.snapshot)throw new BadRequestException('Önce Mikro verilerini yenileyin.');return this.result(quantities)}
 private async result(quantities:Record<string,number>={},s:any=this.snapshot){const p=await this.policy();const purchased=await this.purchasedCodes();const policyKey=JSON.stringify([p,[...purchased].sort()]);const useCache=Object.keys(quantities).length===0;const cached=this.resultCache.get(s);if(useCache&&cached?.policy===policyKey)return cached.value;const value=this.buildResult(s,p,quantities,purchased);if(useCache)this.resultCache.set(s,{policy:policyKey,value});return value}
 private buildResult(s:any,p:Policy,quantities:Record<string,number>,purchased:Set<string>){const items:PlanningItem[]=applyImportedPlanning(s.items,purchased).map((i:any)=>({...i,minimumStock:i.stage==='blank'?(p.blankMinimumStocks?.[i.code]??0):0,minimum:p.minimums[i.code]??(p.useMikroMinimum?i.sourceMinimum:0)}));const result=calculateRequirements({items,orders:s.orders,supplies:s.supplies,quantities});const value={loaded:true,readAt:s.readAt,procurementReadAt:s.procurementReadAt,startedAt:s.startedAt,firm:'SBACNC_TEST',settingsRevision:s.settingsRevision,stockSource:"Mikro stok toplamı",collectionSource:"BiWMS bağlantısı bekleniyor",policy:p,supplies:s.supplies,items:items.map(i=>({code:i.code,name:i.name,stage:i.stage,procurementType:i.procurementType,imported:i.imported,openJobs:s.openJobs?.[i.code]??{total:0,active:0,planned:0},shortCode:i.shortCode,netSales:s.netSales?.[i.code]??0,bom:i.bom,unit:i.unit,stock:i.stock,physicalStock:(i as any).physicalStock,issues:i.issues,minimum:i.minimum,minimumStock:i.minimumStock,sourceMinimum:s.sourceMinimum[i.code]??0})),warnings:s.warnings,...result};return value}
 private refreshPromise:Promise<any>|null=null;
 async refresh(role:string){if(this.refreshPromise)return this.refreshPromise;this.refreshPromise=this.refreshSnapshot(role).finally(()=>{this.refreshPromise=null});return this.refreshPromise;}
 private async refreshSnapshot(role:string){const startedAt=new Date().toISOString();const snapshot=await this.mikro.transferSession(role,undefined,async c=>{
  const page=async(table:string,pk:string,columns:string,where='1=1')=>{const count=number((await c.read(`SELECT COUNT_BIG(*) n FROM dbo.${table} WHERE ${where}`))[0].n);if(count>300000)throw new BadRequestException('Kaynak hacmi sınırı aşıldı; okuma kapsamı daraltılmalı.');const result:any[]=[];for(let offset=0;offset<count;offset+=1000){const rows=await c.read(`SELECT ${columns} FROM dbo.${table} WHERE ${where} ORDER BY ${pk} OFFSET ${offset} ROWS FETCH NEXT 1000 ROWS ONLY`);if(rows.length!==Math.min(1000,count-offset))throw new ConflictException('Mikro verileri okuma sırasında değişti. Yenileyin.');result.push(...rows)}return result};
  const stocks=await page('STOKLAR','sto_Guid','sto_kod,sto_isim,sto_kisa_ismi,sto_cins,sto_birim1_ad,sto_pasif_fl,sto_min_stok','sto_iptal=0');
  const recipes=await page('URUN_RECETELERI','rec_Guid','rec_anakod,rec_anamiktar,rec_anabirim,rec_tuketim_kod,rec_tuketim_miktar,rec_tuketim_birim,rec_fireyuzde,rec_eklenme_sarti,rec_miktar_fonksiyon_adi,rec_tuketim_tur,rec_PlanlamaTipi',"rec_iptal=0 AND rec_cinsi=0 AND rec_anatipi=0 AND rec_tanimkod=N'' AND rec_uretim_tuketim=0");
  const orders=await page('SIPARISLER','sip_Guid','sip_Guid,sip_evrakno_seri,sip_evrakno_sira,sip_satirno,sip_musteri_kod,sip_stok_kod,sip_tarih,sip_teslim_tarih,sip_miktar,sip_teslim_miktar,sip_birim_pntr,sip_tip,sip_cins,sip_firmano,sip_subeno', 'sip_iptal=0 AND sip_kapat_fl=0 AND sip_miktar>sip_teslim_miktar AND sip_cins IN (0,3)');
  const documentNotes=orderDocumentNotes(await c.read("SELECT e.egk_hareket_tip,e.egk_evr_tip,e.egk_evr_seri,e.egk_evr_sira,"+Array.from({length:10},(_,i)=>'e.egk_evracik'+(i+1)).join(',')+" FROM dbo.EVRAK_ACIKLAMALARI e WHERE e.egk_iptal=0 AND e.egk_dosyano=21 AND e.egk_hareket_tip=0 AND e.egk_evr_ustkod=N'' AND EXISTS(SELECT 1 FROM dbo.SIPARISLER s WHERE s.sip_iptal=0 AND s.sip_kapat_fl=0 AND s.sip_miktar>s.sip_teslim_miktar AND s.sip_evrakno_seri=e.egk_evr_seri AND s.sip_evrakno_sira=e.egk_evr_sira AND s.sip_tip=e.egk_hareket_tip AND s.sip_cins=e.egk_evr_tip)"));
  const customers=await c.read('SELECT cari_kod,cari_unvan1 FROM dbo.CARI_HESAPLAR WHERE cari_iptal=0');
  const work=await c.read('SELECT u.upl_isemri,u.upl_kodu,u.upl_uretim_tuket,SUM(u.upl_miktar) planned,i.is_Emri_PlanBitisTarihi due,i.is_EmriDurumu status FROM dbo.URETIM_MALZEME_PLANLAMA u JOIN dbo.ISEMIRLERI i ON i.is_Kod=u.upl_isemri WHERE u.upl_iptal=0 AND i.is_iptal=0 AND i.is_EmriDurumu IN (0,1) GROUP BY u.upl_isemri,u.upl_kodu,u.upl_uretim_tuket,i.is_Emri_PlanBitisTarihi,i.is_EmriDurumu');
  const orderLinks=await c.read('SELECT e.se_Talep_uid orderId,u.upl_isemri job,u.upl_kodu code,e.se_eslesen_miktar-e.se_teslim_miktar quantity FROM dbo.SIPARIS_ESLEME e JOIN dbo.SIPARISLER s ON s.sip_Guid=e.se_Talep_uid JOIN dbo.URETIM_MALZEME_PLANLAMA u ON u.upl_Guid=e.se_Temin_uid JOIN dbo.ISEMIRLERI i ON i.is_Kod=u.upl_isemri WHERE e.se_iptal=0 AND s.sip_iptal=0 AND u.upl_iptal=0 AND u.upl_uretim_tuket=1 AND i.is_iptal=0 AND i.is_EmriDurumu IN(0,1) AND e.se_eslesen_miktar>e.se_teslim_miktar');
  const actual=await c.read(productionActualSql);
  const balances=await c.read('SELECT sth_stok_kod code,SUM(CASE WHEN sth_tip=0 THEN sth_miktar WHEN sth_tip=1 THEN -sth_miktar ELSE 0 END) quantity FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins NOT IN (9,15) AND sth_tarih<=GETDATE() GROUP BY sth_stok_kod');
  const soldRows=await c.read(`SELECT sth_stok_kod code,${salesAmounts} FROM dbo.STOK_HAREKETLERI WHERE ${salesWhere} GROUP BY sth_stok_kod`);
  const netSales=Object.fromEntries(soldRows.map(r=>[r.code,number(r.net)]));
  const sourceMinimum=Object.fromEntries(stocks.map(d=>[d.sto_kod,Math.max(0,number(d.sto_min_stok))]));const stockMap=new Map(balances.map(b=>[b.code,number(b.quantity)]));const names=new Map(customers.map(r=>[r.cari_kod,r.cari_unvan1]));
  const warnings=['Stok: Mikro tüm depolar toplamı; WMS raf/toplama miktarı değildir.','Açık iş emirlerine ayrılan malzemeler bir kez hesaba katılır; aynı iş emri için tekrar alt ürün üretimi önerilmez.','Reçetelerde asıl hammadde kullanılır; alternatifler birlikte toplanmaz.','Öneriler sanal planlamadır. Mikro’da iş emri veya rezervasyon oluşturmaz.','Beklenen girişler termin kontrolü gerektirir; bu ekran kapasite ve teslim tarihi taahhüdü vermez.','Minimum stok ve altı aylık tüketimle tamamlama henüz bu hesaba dahil değildir.'];
  const fasonJobs=semiToFinishedJobs(stocks,work);const candidates=outsourcingCandidateJobs(stocks,work);
  const departureRows=candidates.size?await c.read(departureSelect+' AND h.sth_isemri_gider_kodu IN ('+[...candidates].map(sqlText).join(',')+') ORDER BY h.sth_tarih,h.sth_Guid'):[];
  const today=String((await c.read('SELECT CONVERT(varchar(10),GETDATE(),23) today'))[0].today);const departures=departureDetails(stocks,work,departureRows,today);for(const d of departures)fasonJobs.add(d.job);
  const supplies:PlanningSupply[]=[];const remainingWork=remainingWorkRows(work,actual);
  for(const w of remainingWork.filter(w=>number(w.upl_uretim_tuket)===1&&w.remaining>0)){const outputs=remainingWork.filter(v=>v.upl_isemri===w.upl_isemri&&number(v.upl_uretim_tuket)===1&&v.remaining>0);const materialRows=remainingWork.filter(v=>v.upl_isemri===w.upl_isemri&&number(v.upl_uretim_tuket)!==1&&v.remaining>0);if(outputs.length>1&&materialRows.length)throw new BadRequestException('Birden fazla çıktılı iş emrinin malzeme dağılımı doğrulanmalı: '+w.upl_isemri);supplies.push({id:w.upl_isemri,code:w.upl_kodu,quantity:w.remaining,status:number(w.status),...{orderLinks:orderLinks.filter(l=>l.job===w.upl_isemri&&l.code===w.upl_kodu).map(l=>({orderId:String(l.orderId),quantity:number(l.quantity)}))},orderIds:orderLinks.filter(l=>l.job===w.upl_isemri&&l.code===w.upl_kodu).map(l=>String(l.orderId).replace(/[{}]/g,'').toLowerCase()),materials:materialRows.map(v=>({code:v.upl_kodu,quantity:v.remaining})),due:date(w.due),departures:departures.filter(d=>d.job===w.upl_isemri),kind:fasonJobs.has(w.upl_isemri)&&stocks.some(s=>s.sto_kod===w.upl_kodu&&stockStage(s)==='finished')?'Fason iş emri':'Açık iş emri'})}
  const productionCodes=new Set(stocks.filter(s=>[3,4].includes(number(s.sto_cins))).map(s=>s.sto_kod));
  const relevant=new Set(productionCodes);const components=new Map<string,string[]>();for(const r of recipes)components.set(r.rec_anakod,[...(components.get(r.rec_anakod)??[]),r.rec_tuketim_kod]);const queue=[...productionCodes];for(let n=0;n<queue.length;n++)for(const child of components.get(queue[n])??[])if(!relevant.has(child)){relevant.add(child);queue.push(child)}
  const mikroPurchasedCodes=await readMikroPurchasedCodes(sql=>c.read(sql));
  const purchased=new Set([...await this.purchasedCodes(false),...mikroPurchasedCodes]);
  const items:PlanningItem[]=stocks.filter(s=>relevant.has(s.sto_kod)).map(s=>{const code=s.sto_kod;const kind=number(s.sto_cins);const stage=stockStage(s);const rows=recipes.filter(r=>r.rec_anakod===code);const issues:string[]=[];if(stage!=='raw'&&!rows.length)issues.push('Asıl reçete eksik.');if(number(s.sto_pasif_fl))issues.push('Stok kartı pasif.');if(stage!=='raw'&&!/^(ADET|AD|PCS)$/i.test(s.sto_birim1_ad?.trim()??''))issues.push('Üretim birimi adet olarak doğrulanamadı.');
   const bom=rows.map(r=>{if(number(r.rec_anabirim)!==1||number(r.rec_tuketim_birim)!==1)issues.push('Reçete birim dönüşümü gerekli.');if(number(r.rec_anamiktar)<=0||number(r.rec_tuketim_miktar)<=0)issues.push('Geçersiz reçete katsayısı.');if(number(r.rec_fireyuzde)!==0||number(r.rec_eklenme_sarti)!==0||r.rec_miktar_fonksiyon_adi||number(r.rec_tuketim_tur)!==0||number(r.rec_PlanlamaTipi)!==0)issues.push('Koşullu/fireli/özel reçete kontrolü gerekli.');return {code:r.rec_tuketim_kod,quantity:number(r.rec_tuketim_miktar)/Math.max(1e-9,number(r.rec_anamiktar))}});
   return {code,name:s.sto_isim,shortCode:s.sto_kisa_ismi,stage,unit:s.sto_birim1_ad,stock:Math.max(0,stockMap.get(code)??0),physicalStock:stockMap.get(code)??0,minimum:0,sourceMinimum:sourceMinimum[code]??0,bom,issues:[...new Set(issues)]};});
  for(const o of orders.filter(o=>number(o.sip_tip)===1&&number(o.sip_birim_pntr)===1)){if(items.find(i=>i.code===o.sip_stok_kod)?.stage==='raw'||applyImportedPlanning(items,purchased).some(i=>i.code===o.sip_stok_kod&&i.procurementType==='purchased'))supplies.push({id:'Satın alma '+o.sip_evrakno_seri+' '+o.sip_evrakno_sira+'/'+o.sip_satirno,code:o.sip_stok_kod,quantity:number(o.sip_miktar)-number(o.sip_teslim_miktar),due:date(o.sip_teslim_tarih),kind:'Satın alma'});}
  const sales:PlanningOrder[]=orders.filter(o=>number(o.sip_tip)===0&&productionCodes.has(o.sip_stok_kod)).map(o=>({id:o.sip_Guid,...{series:o.sip_evrakno_seri,sequence:number(o.sip_evrakno_sira),line:number(o.sip_satirno),customerCode:o.sip_musteri_kod,firm:number(o.sip_firmano),branch:number(o.sip_subeno),kind:number(o.sip_cins)},number:o.sip_evrakno_seri+' '+o.sip_evrakno_sira+'/'+o.sip_satirno,customer:o.sip_musteri_kod+' · '+(names.get(o.sip_musteri_kod)??''),notes:documentNotes(o),code:o.sip_stok_kod,date:date(o.sip_tarih),due:date(o.sip_teslim_tarih),quantity:number(o.sip_miktar),delivered:number(o.sip_teslim_miktar),remaining:number(o.sip_miktar)-number(o.sip_teslim_miktar),...(number(o.sip_birim_pntr)!==1?{issue:'Sipariş birim dönüşümü gerekli.'}:{})}));
  return {trackingVersion:2,items,mikroPurchasedCodes,procurementMetadataVersion:1,procurementReadAt:new Date().toISOString(),openJobs:openWorkOrderCounts(work),netSales,orders:sales,supplies,sourceMinimum,warnings,startedAt,readAt:new Date().toISOString(),settingsRevision:c.revision};
 });await mkdir('.local/planning',{recursive:true});await writeFile('.local/planning/snapshot.tmp',JSON.stringify(snapshot));await rename('.local/planning/snapshot.tmp','.local/planning/snapshot.json');this.snapshot=snapshot;const result=await this.result();await writeFile('.local/planning/last-read.tmp',JSON.stringify(result));await rename('.local/planning/last-read.tmp','.local/planning/last-read.json');return result}
}
