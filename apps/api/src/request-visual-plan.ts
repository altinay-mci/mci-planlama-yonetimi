import {BadRequestException} from '@nestjs/common';
/** Current definitions supply defaults; the BOM and visual route define the plan. */
export function visualRecipePlan(code:string,header:any,materials:any[],plans:any[],recipes:any[],routes:any[],steps:any[],centers:any[]){
 const out=materials.find(m=>Number(m.upl_uretim_tuket)===1&&m.upl_kodu===code);
 const inputs=materials.filter(m=>Number(m.upl_uretim_tuket)===0&&Number(m.upl_PlanlamaTipi)===0&&!m.upl_fasoncukod&&Number(m.upl_sarfturu)===0&&Number(m.upl_hesap_tipi)===0);
 if(!out||materials.filter(m=>Number(m.upl_uretim_tuket)===1).length!==1||!plans.length||!inputs.length||header.is_Fason_Fl||Number(header.is_IsemriTipi)!==0)return null;
 const currentMaterials=[out,...recipes.map((r,n)=>{const base=inputs[n]??inputs[0];return {...base,upl_kodu:r.rec_tuketim_kod,upl_satirno:n+1,upl_depno:r.rec_depono,upl_safhano:r.rec_safha_no,upl_miktar:Number(out.upl_miktar)*r.rec_tuketim_miktar/r.rec_anamiktar};})];
 const currentPlans=routes.map((r,n)=>{const step=steps[n],base=plans.find(p=>p.RtP_OperasyonKodu===r.URt_OpKod)??plans[0];let center='';
 if(step.workCenterType==='group'){
  const members=centers.filter(c=>[1,2,3,4,5].some(i=>c['IsM_GrupKodu'+i]===step.workCenterCode));
  if(!members.length)throw new BadRequestException(code+' · '+step.operationCode+': Seçilen iş merkezi grubunda aktif merkez yok: '+step.workCenterCode);
  center=step.locationSource==='operation-detail'?'':members.find(c=>c.IsM_Kodu===base.RtP_PlanlananIsMerkezi)?.IsM_Kodu??(members.length===1?members[0].IsM_Kodu:'');
 }else if(step.workCenterCode){if(!centers.some(c=>c.IsM_Kodu===step.workCenterCode))throw new BadRequestException(code+' · '+step.operationCode+': İş merkezi bulunamadı: '+step.workCenterCode);center=step.workCenterCode;}
 return {...base,RtP_UrunKodu:code,RtP_SatirNo:n,RtP_OperasyonKodu:r.URt_OpKod,RtP_OperasyonSafhaNo:r.URt_ID,RtP_SonrakiSafhaNo:r.URt_BagliRotaID,RtP_OperasyonDetayPtr:step.operationDetailLine??0,RtP_Aciklama:r.URt_Aciklama??'',RtP_PlanlananIsMerkezi:center,RtP_PlanlananEnerji1:r.URt_Enerji1_miktari??0,RtP_PlanlananEnerji2:r.URt_Enerji2_miktari??0,Rtp_CikisPartiMiktari:r.URt_CikisPartiMiktari??0,Rtp_CalisanSayisi:r.URt_CalisanSayisi??0,Rtp_PlanlananKalipKodu:r.URt_KalipKodu??'',Rtp_PlanlananHazirlikElemanIhtiyaci:r.URt_HazirlikElemanIhtiyaci??0,Rtp_PlanlananOperasyonElemanIhtiyaci:r.URt_OperasyonElemanIhtiyaci??0};});
 return {header,materials:currentMaterials,plans:currentPlans,visualPlan:true};
}
