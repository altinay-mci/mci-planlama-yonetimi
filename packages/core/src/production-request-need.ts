import {blankStockPlan} from './blank-stock-plan.js';
export function productionRequestNeed(plan:any,code:string,indexes?:{rows:Map<string,any>;items:Map<string,any>}){
 const row=indexes?indexes.rows.get(code):plan.rows?.find((r:any)=>r.code===code),item=indexes?indexes.items.get(code):plan.items?.find((i:any)=>i.code===code);
 if(row?.grossDemand!==undefined)return {...row,net:row.net+(row.stockReplenishment??0)};
 if(item?.stage!=='blank')return row??(item?{...item,net:0}:undefined);
 const demand=row?.demand??0,minimumStock=plan.policy?.blankMinimumStocks?.[code]??item.minimumStock??item.sourceMinimum??0;
 const incoming=(plan.supplies??[]).filter((s:any)=>s.code===code).reduce((n:number,s:any)=>n+Number(s.quantity),0);
 return {...item,demand,incoming,minimumStock,net:blankStockPlan(item.stock,incoming,demand,minimumStock).net};
}
export function productionRequestEligibility(need:any):{allowed:boolean;manualAllowed:boolean;reason:string;net:number;suggested:number}{
 const net=Number(need?.net);
 const valid=!!need&&need.procurementType!=='purchased'&&['finished','semi','blank'].includes(need.stage)&&Array.isArray(need.issues)&&need.issues.length===0&&Number.isFinite(net);
 const allowed=valid&&net>1e-7,manualAllowed=valid&&net<=1e-7;
 return {allowed,manualAllowed,reason:need?.procurementType==='purchased'?'Hazır alınan / ithal üründe iş emri açılamaz; satın alma ihtiyacını değerlendirin.':allowed?'':'Geçerli üretim ihtiyacı bulunamadı.',net:Number.isFinite(net)?Math.max(0,net):0,suggested:allowed?Math.ceil(Math.max(net,Number(need.minimum)||0)):0};
}
