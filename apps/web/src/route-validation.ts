import {operationRouteLocation,validRouteStep,type RouteStep,type RouteReferences} from './route-selection';
import {validUse} from './consumable-use';
export function routeValidationIssues(steps:RouteStep[],refs:RouteReferences,quantity:number,preserveEmpty:(step:RouteStep)=>boolean=()=>false){
 const issues:{index:number;message:string}[]=[];
 if(!Number.isInteger(quantity)||quantity<1||quantity>1000000)issues.push({index:-1,message:'Hesaplama adedi 1–1.000.000 arasında tam sayı olmalı.'});
 steps.forEach((s,index)=>{const resolved=operationRouteLocation(s,refs,quantity),step=resolved.step,messages:string[]=[];
  if(!refs.operations.some(o=>o.code===step.operationCode))messages.push('Geçerli bir operasyon seçin.');
  if(resolved.issue)messages.push(resolved.issue);
  if(!resolved.issue&&!validRouteStep({...step,setupSeconds:0,runSeconds:0},refs,preserveEmpty(step)))messages.push('İş merkezi veya grup tanımı bulunamadı; operasyonun üretim yeri bağlantısını kontrol edin.');
  if(!Number.isInteger(step.setupSeconds)||step.setupSeconds<0||step.setupSeconds>2147483647)messages.push('Hazırlık süresi geçerli, negatif olmayan tam saniye olmalı.');
  if(!Number.isInteger(step.runSeconds)||step.runSeconds<0||step.runSeconds>2147483647)messages.push('İşlem süresi geçerli, negatif olmayan tam saniye olmalı.');
  if(!(step.consumables??[]).every(validUse))messages.push('Sarf malzemesinin miktarını ve birimini kontrol edin.');
  for(const message of [...new Set(messages)])issues.push({index,message});
 });return issues;
}
