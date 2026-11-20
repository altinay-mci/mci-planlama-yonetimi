import {departureSelect,departureDetails} from './planning-departures.js';
import {salesWhere,salesAmounts} from './planning-sales.js';
import {BadRequestException,Injectable} from '@nestjs/common';
import {MikroApiService} from './mikro-api.service.js';
import {operationProgress} from './planning-progress.js';
import {readOperationWaiting} from './operation-waiting-source.js';
const literal=(v:string)=>"N'"+v.replace(/'/g,"''")+"'";
@Injectable()
export class PlanningProgressService{
 constructor(private readonly mikro:MikroApiService){}
 private salesCache:{revision:number;until:number;value:any}|null=null;
 private waitingCache:{revision:number;until:number;value:any}|null=null;
 async operationWaiting(role:string,refresh=false){
  const status=await this.mikro.status(role);
  if(!refresh&&this.waitingCache?.revision===status.settings.revision&&this.waitingCache.until>Date.now())return this.waitingCache.value;
  const value=await this.mikro.transferSession(role,undefined,readOperationWaiting);
  this.waitingCache={revision:status.settings.revision,until:Date.now()+30000,value};return value;
 }
 async salesSummary(role:string,refresh=false){
  const status=await this.mikro.status(role);if(!refresh&&this.salesCache?.revision===status.settings.revision&&this.salesCache.until>Date.now())return this.salesCache.value;
  const value=await this.mikro.transferSession(role,undefined,async c=>{
   const active="SELECT is_Kod FROM dbo.ISEMIRLERI WHERE is_iptal=0 AND is_EmriDurumu=1";
   const routes=await c.read(`SELECT r.RtP_Guid id,r.RtP_IsEmriKodu job,r.RtP_UrunKodu code,r.RtP_OperasyonSafhaNo phase,r.RtP_SatirNo line,r.RtP_OperasyonKodu operation,o.Op_Aciklama operationName,r.RtP_PlanlananMiktar planned,r.RtP_TamamlananMiktar recordedCompleted,r.RtP_Kapandi_fl closed,r.RtP_Basladi_fl started FROM dbo.URETIM_ROTA_PLANLARI r LEFT JOIN dbo.URETIM_OPERASYONLARI o ON o.Op_Kodu=r.RtP_OperasyonKodu AND o.Op_iptal=0 WHERE r.RtP_iptal=0 AND r.RtP_IsEmriKodu IN(${active}) ORDER BY r.RtP_IsEmriKodu,r.RtP_UrunKodu,r.RtP_OperasyonSafhaNo,r.RtP_SatirNo`);
   if(routes.length>20000)throw new BadRequestException('Aktif rota hacmi sınırı aşıldı.');
   const receipts=await c.read(`SELECT OpT_RotaPlan_uid id,OpT_RotaPlan_uid routeId,OpT_IsEmriKodu job,OpT_UrunKodu code,SUM(OpT_TamamlananMiktar) completed,SUM(OpT_BozukMiktar) defective FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_IsEmriKodu IN(${active}) GROUP BY OpT_RotaPlan_uid,OpT_IsEmriKodu,OpT_UrunKodu`);
   const groups=new Map<string,any[]>();for(const r of routes){const key=r.job+'\0'+r.code;groups.set(key,[...(groups.get(key)??[]),r]);}
   return {readAt:new Date().toISOString(),jobs:[...groups.values()].map(rows=>{const detail=operationProgress(rows,receipts.filter(r=>r.job===rows[0].job&&r.code===rows[0].code));return {job:rows[0].job,code:rows[0].code,progress:detail.progress,operations:detail.operations.map(o=>({phase:o.phase,operation:o.operation,operationName:o.operationName,percent:o.planned>0?Math.floor(Math.max(0,Math.min(1,o.completed/o.planned))*1000)/10:null})),currentOperation:rows.find(r=>r.operation===(detail.operations.find(o=>o.status==='Devam ediyor')??detail.operations.find(o=>o.status==='Bekliyor'))?.operation)?.operationName??null,unmatched:detail.unmatched.length}})};
  });this.salesCache={revision:status.settings.revision,until:Date.now()+30000,value};return value;
 }
 async monthlySales(code:string,role:string){
  if(!code||code.length>100||/[\x00-\x1f]/.test(code))throw new BadRequestException('Geçersiz ürün kodu.');
  return this.mikro.transferSession(role,undefined,async c=>{
   const stock=await c.read(`SELECT sto_kod code,sto_isim name,sto_birim1_ad unit FROM dbo.STOKLAR WHERE sto_kod=${literal(code)} AND sto_iptal=0`);
   if(!stock.length)throw new BadRequestException('Stok kartı bulunamadı.');
   const months=await c.read(`SELECT YEAR(sth_tarih) year,MONTH(sth_tarih) month,${salesAmounts} FROM dbo.STOK_HAREKETLERI WHERE ${salesWhere} AND sth_stok_kod=${literal(code)} GROUP BY YEAR(sth_tarih),MONTH(sth_tarih) ORDER BY YEAR(sth_tarih) DESC,MONTH(sth_tarih) DESC`);
   return {...stock[0],readAt:new Date().toISOString(),months:months.map(m=>({year:Number(m.year),month:Number(m.month),sold:Number(m.sold),returned:Number(m.returned),net:Number(m.net)}))};
  });
 }
 async read(code:string,role:string,job?:string){
  if(job&&(job.length>100||/[\x00-\x1f]/.test(job)))throw new BadRequestException('Geçersiz iş emri.');
  if(!code||code.length>100||/[\x00-\x1f]/.test(code))throw new BadRequestException('Geçersiz ürün kodu.');
  return this.mikro.transferSession(role,undefined,async c=>{
   const stock=literal(code);
   const jobs=await c.read(`SELECT i.is_Kod job,i.is_Ismi name,i.is_EmriDurumu status,i.is_Emri_PlanBitisTarihi due FROM dbo.ISEMIRLERI i WHERE i.is_iptal=0 AND i.is_EmriDurumu IN (${job?'0,1,2':'0,1'}) ${job?'AND i.is_Kod='+literal(job):''} AND (EXISTS(SELECT 1 FROM dbo.URETIM_MALZEME_PLANLAMA u WHERE u.upl_iptal=0 AND u.upl_uretim_tuket=1 AND u.upl_isemri=i.is_Kod AND u.upl_kodu=${stock}) OR EXISTS(SELECT 1 FROM dbo.URETIM_ROTA_PLANLARI r WHERE r.RtP_iptal=0 AND r.RtP_IsEmriKodu=i.is_Kod AND r.RtP_UrunKodu=${stock})) ORDER BY i.is_Emri_PlanBitisTarihi,i.is_Kod`);
   if(!jobs.length)return {code,readAt:new Date().toISOString(),jobs:[]};
   const filter=`IN (${jobs.map(j=>literal(j.job)).join(',')})`;
   const work=await c.read(`SELECT upl_isemri,upl_kodu,upl_uretim_tuket,upl_miktar planned FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_iptal=0 AND upl_isemri ${filter}`);
   const stocks=await c.read(`SELECT sto_kod,sto_isim,sto_cins,sto_birim1_ad FROM dbo.STOKLAR WHERE sto_iptal=0 AND sto_kod IN (SELECT upl_kodu FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_iptal=0 AND upl_isemri ${filter})`);
   const movementRows=await c.read(departureSelect+' AND h.sth_isemri_gider_kodu '+filter+' ORDER BY h.sth_tarih,h.sth_Guid');
   const today=String((await c.read('SELECT CONVERT(varchar(10),GETDATE(),23) today'))[0].today);const departures=departureDetails(stocks,work,movementRows,today);
   const routes=await c.read(`SELECT r.RtP_Guid id,r.RtP_IsEmriKodu job,r.RtP_UrunKodu code,r.RtP_OperasyonSafhaNo phase,r.RtP_SatirNo line,r.RtP_OperasyonKodu operation,o.Op_Aciklama operationName,r.RtP_PlanlananMiktar planned,r.RtP_TamamlananMiktar recordedCompleted,r.RtP_PlanlananIsMerkezi center,m.IsM_Aciklama centerName,m.IsM_MakinaKodu machine,CASE WHEN d.Opd_ismerkezi_tipi=1 THEN d.Opd_IsmerkeziorGrupKod ELSE NULL END workCenterGroup,g.imgr_isim workCenterGroupName,r.RtP_Kapandi_fl closed,r.RtP_Basladi_fl started FROM dbo.URETIM_ROTA_PLANLARI r LEFT JOIN dbo.URETIM_OPERASYONLARI o ON o.Op_Kodu=r.RtP_OperasyonKodu AND o.Op_iptal=0 LEFT JOIN dbo.IS_MERKEZLERI m ON m.IsM_Kodu=r.RtP_PlanlananIsMerkezi AND m.IsM_iptal=0 LEFT JOIN dbo.URETIM_OPERASYON_DETAYLARI d ON d.Opd_OpKodu=r.RtP_OperasyonKodu AND d.Opd_SatirNo=r.RtP_OperasyonDetayPtr AND d.Opd_iptal=0 LEFT JOIN dbo.ISMERKEZI_GRUPLARI g ON g.imgr_kod=d.Opd_IsmerkeziorGrupKod AND d.Opd_ismerkezi_tipi=1 AND g.imgr_iptal=0 WHERE r.RtP_iptal=0 AND r.RtP_UrunKodu=${stock} AND r.RtP_IsEmriKodu ${filter} ORDER BY r.RtP_IsEmriKodu,r.RtP_OperasyonSafhaNo,r.RtP_SatirNo`);
   const receipts=await c.read(`SELECT OpT_Guid id,OpT_RotaPlan_uid routeId,OpT_IsEmriKodu job,OpT_UrunKodu code,OpT_firmano firm,OpT_subeno branch,OpT_EvrakNoSeri series,OpT_EvrakNoSira number,OpT_EvrakSatirNo line,OpT_OperasyonSafhaNo phase,OpT_OperasyonKodu operation,OpT_baslamatarihi startedAt,OpT_bitis_tarihi endedAt,OpT_TamamlananMiktar completed,OpT_BozukMiktar defective,OpT_ismerkezi center,OpT_PersonelKodu person,Opt_aciklama description FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_UrunKodu=${stock} AND OpT_IsEmriKodu ${filter} ORDER BY OpT_bitis_tarihi,OpT_EvrakNoSeri,OpT_EvrakNoSira,OpT_EvrakSatirNo`);
   return {code,readAt:new Date().toISOString(),jobs:jobs.map(j=>({...j,status:Number(j.status),departures:departures.filter(d=>d.job===j.job),...operationProgress(routes.filter(r=>r.job===j.job),receipts.filter(r=>r.job===j.job))}))};
  });
 }
}
