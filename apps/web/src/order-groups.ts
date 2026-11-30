import type {PlanningOrder,PlanningItem,PlanningResultRow} from '@mci/core';
import {stageEntries} from './order-workbench-model';
import {orderPlanCodes} from './order-status';
type Entries=ReturnType<typeof stageEntries>;
export function importWaitingOrderIds(orders:PlanningOrder[],items:PlanningItem[],rows:PlanningResultRow[]){
 const index=new Map(items.map(i=>[i.code,i]));return new Set(orders.filter(o=>{
  const item=index.get(o.code);if(!item?.imported&&item?.procurementType!=='purchased')return false;
  const codes=orderPlanCodes(rows,items,o);return orderLineSummary(o,stageEntries(o,'finished',items,rows,codes),stageEntries(o,'semi',items,rows,codes)).importOrderRequired;
 }).map(o=>o.id));
}
export function orderLineSummary(order:PlanningOrder,finished:Entries,semi:Entries){
 const own=finished.filter(e=>e.item.code===order.code),departures=[...new Map(own.flatMap(e=>e.sources.filter(s=>s.kind==='Fason iş emri').flatMap(s=>s.departures??[])).map(d=>[d.id,d])).values()];
 const stock=Math.min(Math.max(0,order.remaining),own.reduce((n,e)=>n+e.stockUsed,0));
 const importOrderRequired=Boolean(own.some(e=>e.item.imported)&&own.some(e=>e.net>0)&&(!semi.length||semi.some(e=>e.net>0))||own.some(e=>e.item.procurementType==='purchased'&&e.net>0));
 return {importOrderRequired,stock,totalStock:own.length&&own.every(e=>typeof e.item.stock==='number')?own.reduce((n,e)=>n+e.item.stock!,0):null,semiStock:semi.length&&semi.every(e=>typeof e.item.stock==='number')?semi.reduce((n,e)=>n+e.item.stock!,0):null,semiProduction:[...new Map(semi.flatMap(e=>e.sources.filter(s=>s.kind==='Açık iş emri')).map(s=>[s.id,s])).values()].reduce((n,s)=>n+s.quantity,0),pending:own.reduce((n,e)=>n+e.net,0),outsourcing:departures.reduce((n,d)=>n+d.quantity,0),departures};
}
export type OrderGroupMetrics={stock:number;remaining:number;ready:boolean;semiProduction:boolean;outsourcing:boolean;pending:boolean};
export function orderGroupMetrics(order:PlanningOrder,finished:Entries,semi:Entries):OrderGroupMetrics{
 const remaining=Math.max(0,order.remaining),stock=Math.min(remaining,finished.filter(e=>e.item.code===order.code).reduce((n,e)=>n+e.stockUsed,0));
 return {stock,remaining,ready:remaining>0&&!order.issue&&stock+1e-7>=remaining,semiProduction:semi.some(e=>e.sources.some(s=>s.quantity>0&&s.kind==='Açık iş emri')),outsourcing:finished.some(e=>e.sources.some(s=>s.kind==='Fason iş emri'&&(s.departures??[]).some(d=>d.quantity>0))),pending:finished.some(e=>e.net>0)};
}
export function groupPlanningOrders(orders:PlanningOrder[],metrics:Map<string,OrderGroupMetrics>){
 const groups=new Map<string,{key:string;number:string;customer:string;date:string;orders:PlanningOrder[]}>();
 for(const order of orders){const number=order.number.replace(/\/\d+\s*$/,'').trim()||order.id,key=JSON.stringify([number,order.customer,order.date]);if(!groups.has(key))groups.set(key,{key,number,customer:order.customer,date:order.date,orders:[]});groups.get(key)!.orders.push(order)}
 return [...groups.values()].map(g=>{const list=g.orders.map(o=>metrics.get(o.id)),remaining=list.reduce((n,m)=>n+(m?.remaining??0),0),stock=list.reduce((n,m)=>n+(m?.stock??0),0);return {...g,ready:list.length>0&&list.every(m=>m?.ready),readyCount:list.filter(m=>m?.ready).length,semiCount:list.filter(m=>m?.semiProduction).length,fasonCount:list.filter(m=>m?.outsourcing).length,pendingCount:list.filter(m=>m?.pending).length,percentage:remaining>0?Math.min(100,Math.floor(stock/remaining*100)):0}});
}
