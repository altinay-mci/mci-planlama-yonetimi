/** Retain a native plan's concrete machine only when it still belongs to the current route group. */
export function matchesRouteCenter(route:any,plan:any,centers:any[]){
 if(route.URt_ismerkezi_tipi===0)return plan.RtP_PlanlananIsMerkezi===route.URt_IsmerkeziveyaGrupKod;
 if(route.URt_ismerkezi_tipi!==1||!route.URt_IsmerkeziveyaGrupKod)return false;
 const center=centers.find(c=>c.IsM_Kodu===plan.RtP_PlanlananIsMerkezi);
 return !!center&&[1,2,3,4,5].some(n=>center['IsM_GrupKodu'+n]===route.URt_IsmerkeziveyaGrupKod);
}
