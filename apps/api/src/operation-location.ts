import {BadRequestException} from '@nestjs/common';
import {resolveOperationLocation,type OperationLocationDetail} from '@mci/core';
export function operationLocationDetails(rows:any[]):OperationLocationDetail[]{return rows.map(r=>({id:String(r.Opd_Guid).replace(/[{}]/g,'').toLowerCase(),operationCode:String(r.Opd_OpKodu).trim(),label:String(r.Opd_special1||'Satır '+r.Opd_SatirNo),line:Number(r.Opd_SatirNo),workCenterType:(Number(r.Opd_ismerkezi_tipi)===1?'group':Number(r.Opd_ismerkezi_tipi)===0?'center':'invalid') as OperationLocationDetail['workCenterType'],workCenterCode:String(r.Opd_IsmerkeziorGrupKod??'').trim(),priority:Number(r.Opd_Oncelik??1),minQuantity:Number(r.Opd_Asgari_Miktar??0),maxQuantity:Number(r.Opd_Azami_Miktar??0)}));}
export async function readOperationLocationCatalog(read:(q:string)=>Promise<any[]>){
 const details=operationLocationDetails(await read('SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_iptal=0 ORDER BY Opd_OpKodu,Opd_SatirNo'));
 const workCenters=(await read('SELECT * FROM dbo.IS_MERKEZLERI WHERE IsM_iptal=0 ORDER BY IsM_Kodu')).map(r=>({code:r.IsM_Kodu,name:r.IsM_Aciklama,machineCode:r.IsM_MakinaKodu??'',groups:[1,2,3,4,5].map(n=>r['IsM_GrupKodu'+n]).filter(Boolean)}));
 const groups=(await read('SELECT imgr_kod,imgr_isim FROM dbo.ISMERKEZI_GRUPLARI WHERE imgr_iptal=0 ORDER BY imgr_kod')).map(r=>({code:r.imgr_kod,name:r.imgr_isim,groups:[]}));
 return {details,workCenters,groups};
}
export type OperationLocationCatalog=Awaited<ReturnType<typeof readOperationLocationCatalog>>;
export function jobOperationLocations(code:string,quantity:number,steps:any[],rows:any[],centers:any[],groupCodes?:string[]){
 const details=operationLocationDetails(rows);
 return steps.map(step=>{const result=resolveOperationLocation(step.operationCode,quantity,details,step.operationDetailId);if(!result.detail)throw new BadRequestException(code+' · '+result.issue);const d=result.detail;
  if(!d.workCenterCode)throw new BadRequestException(code+' · '+step.operationCode+': Operasyon detayındaki üretim yeri boş.');
  if(d.workCenterType==='group'&&groupCodes&&!groupCodes.includes(d.workCenterCode))throw new BadRequestException(code+' · '+step.operationCode+': Operasyon detayındaki grup bulunamadı: '+d.workCenterCode);
  const members=d.workCenterType==='group'?centers.filter(c=>[1,2,3,4,5].some(n=>c['IsM_GrupKodu'+n]===d.workCenterCode)):centers.filter(c=>c.IsM_Kodu===d.workCenterCode);
  if(!members.length)throw new BadRequestException(code+' · '+step.operationCode+': Operasyon detayındaki merkez/grupta aktif iş merkezi yok: '+d.workCenterCode);
  return {...step,workCenterType:d.workCenterType,workCenterCode:d.workCenterCode,operationDetailLine:d.line,operationDetailId:d.id,locationSource:'operation-detail',eligibleCenters:members.map(c=>c.IsM_Kodu)};
 });
}
