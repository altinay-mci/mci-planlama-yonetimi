import {BadRequestException} from '@nestjs/common';
import {operationWaitingRows} from './operation-waiting.js';
type Reader={read:(sql:string)=>Promise<Record<string,any>[]>};
export async function readOperationWaiting(c:Reader){
 const operations=await c.read('SELECT Op_Kodu code,Op_Aciklama name FROM dbo.URETIM_OPERASYONLARI WHERE Op_iptal=0 ORDER BY Op_Kodu');
 const routes=await c.read(`SELECT TOP (20001) r.RtP_Guid id,r.RtP_IsEmriKodu job,r.RtP_UrunKodu code,s.sto_isim productName,s.sto_birim1_ad unit,
 i.is_EmriDurumu jobStatus,i.is_Emri_PlanBitisTarihi due,r.RtP_OperasyonSafhaNo phase,r.RtP_SatirNo line,r.RtP_OperasyonKodu operation,o.Op_Aciklama operationName,
 r.RtP_PlanlananMiktar planned,r.RtP_TamamlananMiktar recordedCompleted,r.RtP_Kapandi_fl closed,r.RtP_Basladi_fl started,
 r.RtP_PlanlananSure duration,r.RtP_PlanlananSetupSuresi setup,r.RtP_PlanlananIsMerkezi center,m.IsM_Aciklama centerName,
 CASE WHEN d.Opd_ismerkezi_tipi=1 THEN d.Opd_IsmerkeziorGrupKod ELSE NULL END workCenterGroup,g.imgr_isim workCenterGroupName
 FROM dbo.URETIM_ROTA_PLANLARI r JOIN dbo.ISEMIRLERI i ON i.is_Kod=r.RtP_IsEmriKodu AND i.is_iptal=0 AND i.is_EmriDurumu IN(0,1)
 LEFT JOIN dbo.STOKLAR s ON s.sto_kod=r.RtP_UrunKodu AND s.sto_iptal=0
 LEFT JOIN dbo.URETIM_OPERASYONLARI o ON o.Op_Kodu=r.RtP_OperasyonKodu AND o.Op_iptal=0
 LEFT JOIN dbo.IS_MERKEZLERI m ON m.IsM_Kodu=r.RtP_PlanlananIsMerkezi AND m.IsM_iptal=0
 LEFT JOIN dbo.URETIM_OPERASYON_DETAYLARI d ON d.Opd_OpKodu=r.RtP_OperasyonKodu AND d.Opd_SatirNo=r.RtP_OperasyonDetayPtr AND d.Opd_iptal=0
 LEFT JOIN dbo.ISMERKEZI_GRUPLARI g ON g.imgr_kod=d.Opd_IsmerkeziorGrupKod AND d.Opd_ismerkezi_tipi=1 AND g.imgr_iptal=0
 WHERE r.RtP_iptal=0 ORDER BY r.RtP_IsEmriKodu,r.RtP_UrunKodu,r.RtP_OperasyonSafhaNo,r.RtP_SatirNo`);
 if(routes.length>20000)throw new BadRequestException('Operasyon listesi 20.000 rota satırını aşıyor; eksik liste gösterilmedi.');
 const receipts=await c.read(`SELECT TOP (20001) h.OpT_RotaPlan_uid id,h.OpT_RotaPlan_uid routeId,h.OpT_IsEmriKodu job,h.OpT_UrunKodu code,SUM(h.OpT_TamamlananMiktar) completed,SUM(h.OpT_BozukMiktar) defective
 FROM dbo.URETIM_OPERASYON_HAREKETLERI h JOIN dbo.ISEMIRLERI i ON i.is_Kod=h.OpT_IsEmriKodu AND i.is_iptal=0 AND i.is_EmriDurumu IN(0,1)
 WHERE h.OpT_iptal=0 GROUP BY h.OpT_RotaPlan_uid,h.OpT_IsEmriKodu,h.OpT_UrunKodu`);
 if(receipts.length>20000)throw new BadRequestException('Tamamlama fişi hacmi sınırı aşıldı; eksik liste gösterilmedi.');
 const today=String((await c.read('SELECT CONVERT(varchar(10),GETDATE(),23) today'))[0].today);
 const rows=operationWaitingRows(routes,receipts,today);
 // Include route codes missing from the reference catalog so no open work is hidden.
 const catalog=new Map(operations.map(o=>[String(o.code),{code:String(o.code),name:String(o.name??'')}]));
 for(const r of routes)if(!catalog.has(String(r.operation)))catalog.set(String(r.operation),{code:String(r.operation),name:String(r.operationName??'')});
 return {readAt:new Date().toISOString(),today,operations:[...catalog.values()].sort((a,b)=>a.code.localeCompare(b.code,'tr')),rows};
}
