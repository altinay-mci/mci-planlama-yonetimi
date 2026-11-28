import {orderPlanCodes,itemIndex} from './order-status';
import {stageEntries} from './order-workbench-model';
const sum=(rows:any[],key:string)=>rows.reduce((n,r)=>n+(Number(r[key])||0),0);
export function salesCustomerGroups<T extends {order:any}>(rows:T[]){
 const groups=new Map<string,{key:string;name:string;code:string;rows:T[]}>();
 for(const entry of rows){
  const label=String(entry.order.customer??'').trim(),match=/^\s*(\d+(?:\.\d+)+)\s*[·•]\s*(.*)$/u.exec(label);
  const code=String(entry.order.customerCode??match?.[1]??'').trim(),name=match?.[2]||label||'Müşteri bilgisi yok',key=code?'code:'+code:label?'name:'+label:'order:'+entry.order.id;
  let group=groups.get(key);if(!group){group={key,name,code,rows:[]};groups.set(key,group)}group.rows.push(entry);
 }
 return [...groups.values()];
}
export function salesOrderRows(data:any){
 const items=data.items??[],rows=data.rows??[],index=itemIndex<any>(items),rowIndex=new Map<string,any>(rows.map((r:any)=>[r.code,r]));
 const uncoated=new Map<string,any[]>();
 for(const item of items){if(item.stage!=='finished'||!(/kaplamasız|\bBF\b/i.test(item.name)||/^180\d{3}0\d/.test(item.code)))continue;const components=item.bom.filter((b:any)=>index.get(b.code)?.stage==='semi'&&b.quantity===1);if(components.length===1)uncoated.set(components[0].code,[...(uncoated.get(components[0].code)??[]),item]);}
 const uncoatedBalances=new Map<string,number>(items.map((i:any)=>[i.code,Math.max(0,Number(i.stock??0)-Number(rowIndex.get(i.code)?.stockUsed??0)-Number(rowIndex.get(i.code)?.reservedStock??0)-Number(rowIndex.get(i.code)?.usedAsUncoated??0))]));
 const orders=[...(data.orders??[])].sort((a:any,b:any)=>a.due.localeCompare(b.due)||a.quantity-b.quantity||a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 return orders.map((order:any)=>{
  const product=index.get(order.code),codes=orderPlanCodes(rows,items,order),finished=stageEntries(order,'finished',items,rows,codes),semi=stageEntries(order,'semi',items,rows,codes);
  const ready=Math.min(order.remaining,sum(finished,'stockUsed')),fasonSources=finished.flatMap(e=>e.sources.filter(s=>s.kind==='Fason iş emri'&&s.allocated>0).map(s=>({...s,code:e.item.code})));
  const required=(product?.bom??[]).filter((b:any)=>index.get(b.code)?.stage==='semi');
  const semiStock=required.length?Math.min(...required.map((b:any)=>{const entry=semi.find(e=>e.item.code===b.code);return b.quantity>0?(entry?.stockUsed??0)/b.quantity:0})):0,semis=(product?.bom??[]).filter((b:any)=>index.get(b.code)?.stage==='semi'&&b.quantity===1).map((b:any)=>b.code);
  const candidates=required.length===1?[...new Map<string,any>(semis.flatMap((code:string)=>uncoated.get(code)??[]).filter((i:any)=>i.code!==order.code).map((i:any)=>[i.code,i])).values()]:[];
  let rest=Math.max(0,order.remaining-ready-sum(fasonSources,'allocated')-semiStock);const modern=rows.some((r:any)=>r.grossDemand!==undefined),uncoatedSources=finished.flatMap(e=>e.uncoatedSources??[]);const uncoatedStock=modern?[...new Map<string,any>([...candidates,...uncoatedSources.map(s=>index.get(s.code)).filter(Boolean)].map((i:any)=>[i.code,i])).values()].map((i:any)=>({code:i.code,name:i.name,stock:i.stock,allocated:uncoatedSources.filter(s=>s.code===i.code).reduce((n,s)=>n+s.allocated,0)})):candidates.map(i=>{const available=uncoatedBalances.get(i.code)??0,allocated=Math.min(available,rest);rest-=allocated;uncoatedBalances.set(i.code,available-allocated);return {code:i.code,name:i.name,stock:i.stock,allocated}});
  const production=semi.flatMap(e=>e.sources.filter(s=>s.allocated>0).map(s=>({...s,code:e.item.code}))),issues=[...new Set([order.issue,...[...finished,...semi].flatMap(e=>[...(e.item.issues??[]),...(e.row?.issues??[])])].filter(Boolean))];
  const fason=sum(fasonSources,'allocated'),uncoatedUsed=sum(uncoatedStock,'allocated'),semiAvailable=semiStock+uncoatedUsed,producing=sum(production,'allocated');
  const purchaseSources=finished.flatMap(e=>e.sources.filter(s=>s.kind==='Satın alma'&&s.allocated>0)),purchaseIncoming=sum(purchaseSources,'allocated'),purchaseNeed=sum(finished,'net');
  const state=issues.length?'control':product?.procurementType==='purchased'?(purchaseNeed>0?'purchase':purchaseIncoming>0?'purchasing':'ready'):ready>=order.remaining?'ready':ready>0||semiAvailable>0?'partial':fason>0?'fason':production.some(s=>s.status!==0)?'production':production.length?'planned':'waiting';
  return {order,product,purchaseSources,purchaseIncoming,purchaseNeed,ready,semi,semiStock,uncoatedStock,uncoatedUsed,semiAvailable,fason,fasonSources,production,producing,state,issues};
 });
}
