import type {RouteStep} from './production.service.js';
/** Local order is execution order. Mikro displays the dependency tree in reverse. */
export function routeExport(code:string,steps:RouteStep[]){
 return steps.map((s,i)=>({URt_RotaUrunKodu:code,URt_cinsi:0,URt_SatirNo:i,URt_ID:i+1,URt_BagliRotaID:i===steps.length-1?0:i+2,URt_OpKod:s.operationCode,URt_Aciklama:s.description,
  // 1 uses the explicit seconds below; 0 resolves operation details instead.
  URt_RotaIsMerkeziveSureTespitTipi:1,URt_ismerkezi_tipi:s.workCenterType==='group'?1:0,URt_IsmerkeziveyaGrupKod:s.workCenterCode,URt_SabitHazirlikSuresi:s.setupSeconds,URt_DegiskenOperasyonSuresi:s.runSeconds,URt_UretimMiktari:1,URt_SabitOperasyonSuresi:0,URt_OperasyonSureCarpani:1}));
}
/** Consume the input at the first execution operation, not beside the route root. */
export function recipePhase(steps:unknown[]){return {rec_safha_no:steps.length?1:0,rec_safha_turu:'0'};}
