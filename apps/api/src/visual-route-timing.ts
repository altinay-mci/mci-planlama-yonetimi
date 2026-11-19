import {BadRequestException} from '@nestjs/common';
export function applyVisualRouteTimes(code:string,routes:any[],steps:any[],quantity:number){
 if(!steps.length||routes.length!==steps.length||routes.some((r,n)=>r.URt_OpKod!==steps[n].operationCode))throw new BadRequestException(code+': Görsel rota operasyonları Mikro rota sırasıyla eşleşmiyor; önce rota aktarımını tamamlayın.');
 return routes.map((r,n)=>{
  const s=steps[n];
  if(![s.setupSeconds,s.runSeconds].every(v=>Number.isInteger(v)&&v>=0&&v<=2147483647)||!Number.isSafeInteger(s.setupSeconds+s.runSeconds*quantity)||s.setupSeconds+s.runSeconds*quantity>2147483647)throw new BadRequestException(code+' · '+s.operationCode+': Kayıtlı görsel rota süresi geçersiz veya toplam süre sınırı aşılıyor.');
  return {...r,URt_SabitHazirlikSuresi:s.setupSeconds,URt_DegiskenOperasyonSuresi:s.runSeconds,...(r.URt_OperasyonSureCarpani!==null&&r.URt_OperasyonSureCarpani!==undefined&&Number(r.URt_OperasyonSureCarpani)===0?{URt_OperasyonSureCarpani:1}:{})};
 });
}
