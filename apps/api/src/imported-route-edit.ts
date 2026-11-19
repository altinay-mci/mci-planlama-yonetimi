import {routeExport} from './route-export.js';
import {mergeImportedPatch} from './imported-production-patch.js';
import type {RouteStep} from './production.service.js';
const fields:Record<string,string>={operationCode:'URt_OpKod',description:'URt_Aciklama',workCenterCode:'URt_IsmerkeziveyaGrupKod',workCenterType:'URt_ismerkezi_tipi',setupSeconds:'URt_SabitHazirlikSuresi',runSeconds:'URt_DegiskenOperasyonSuresi'};
export function importedRouteEdit(code:string,source:any[],previous:RouteStep[],steps:RouteStep[],data:any){
 const sorted=[...source].sort((a,b)=>Number(a.URt_SatirNo)-Number(b.URt_SatirNo));
 if(Array.isArray(data.routeReplacementRows)||sorted.length!==steps.length){
  // An explicit structural edit replaces this card's route, never the copied source card.
  const max=Math.max(-1,...sorted.map(r=>Number(r.URt_SatirNo)));
  const rows=routeExport(code,steps).map((row,i)=>({...row,URt_SatirNo:sorted[i]?.URt_SatirNo??max+1+i-sorted.length}));
  return {routePatchRows:[],routeReplacementRows:rows};
 }
 const changes=steps.map((step:any,position)=>{
  const changed=Object.entries(fields).filter(([key])=>step[key]!==previous[position]?.[key as keyof RouteStep]);
  const values=Object.fromEntries(changed.map(([key,field])=>[field,key==='workCenterType'?(step[key]==='group'?1:0):step[key]]));
  // The editor stores seconds per unit; explicitly use those values after a manual timing/location edit.
  if(changed.some(([key])=>key!=='description'))Object.assign(values,{URt_RotaIsMerkeziveSureTespitTipi:1,URt_UretimMiktari:1,URt_SabitOperasyonSuresi:0,URt_OperasyonSureCarpani:1,URt_SabitHazirlikSuresi:step.setupSeconds,URt_DegiskenOperasyonSuresi:step.runSeconds});
  return {position,values};
 }).filter(c=>Object.keys(c.values).length);
 return {routePatchRows:mergeImportedPatch(data.routePatchRows,sorted,'URt_SatirNo',{URt_RotaUrunKodu:code,URt_cinsi:0},changes)};
}
