import {allocationStatus,type OrderStatus} from './order-status';
import type {PlanningOrder,PlanningResultRow} from '@mci/core';
export const workbenchStages=['finished','semi','blank'] as const;
export type WorkbenchStage=typeof workbenchStages[number];
type Item={code:string;name:string;imported?:boolean;stage:string;procurementType?:'manufactured'|'purchased';stock?:number|null;bom:{code:string;quantity:number}[];issues?:string[]};
export function stageEntries(order:PlanningOrder,stage:WorkbenchStage,items:Item[],rows:PlanningResultRow[],codes:Set<string>){
 const rowIndex=new Map(rows.map(r=>[r.code,r]));const all=new Set(codes);for(const r of rows)if(r.allocations.some(a=>a.orderId===order.id))all.add(r.code);
 return items.filter(i=>all.has(i.code)&&i.stage===stage).map(item=>{const row=rowIndex.get(item.code);const allocations=(row?.allocations??[]).filter(a=>a.orderId===order.id&&(stage!=='finished'||a.parent===order.number));const sum=(key:'quantity'|'stock'|'incoming'|'net'|'proposal'|'uncoated')=>allocations.reduce((n,a)=>n+(a[key]??0),0);const gross=(row?.grossAllocations??allocations).filter(a=>a.orderId===order.id&&(stage!=='finished'||a.parent===order.number));const sources=(row?.supplies??[]).map(s=>({...s,allocated:allocations.flatMap(a=>a.incomingSources??[]).filter(a=>a.id===s.id).reduce((n,a)=>n+a.allocated,0)}));const state:OrderStatus=row&&allocations.length?allocationStatus(row,allocations,rows,order):(item.issues?.length?'control':'upper');return {item,row,allocations,sources,state,quantity:gross.reduce((n,a)=>n+a.quantity,0),uncoated:sum('uncoated'),uncoatedSources:allocations.flatMap(a=>a.uncoatedSources??[]),stockUsed:sum('stock'),incoming:sum('incoming'),net:sum('net'),proposal:sum('proposal')}});
}
export function compactStage(entries:ReturnType<typeof stageEntries>){
 if(!entries.length)return {state:'upper' as OrderStatus,empty:true,proposal:0,incoming:0,reasons:[] as string[]};
 const states=entries.map(e=>e.state),priority:OrderStatus[]=['purchase','purchasing','control','proposal','ready','fason','incoming','uncoated','covered','upper'];
 return {state:priority.find(s=>states.includes(s))!,empty:false,proposal:entries.reduce((n,e)=>n+e.proposal,0),incoming:entries.reduce((n,e)=>n+e.incoming,0),reasons:[...new Set(entries.filter(e=>e.state==='control').flatMap(e=>controlReasons(e).map(reason=>e.item.code+': '+reason)))]};
}

export function controlReasons(entry:ReturnType<typeof stageEntries>[number]):string[]{
 const issues=[...new Set([...(entry.row?.issues??[]),...(entry.item.issues??[])].filter(Boolean))];
 if(issues.length)return issues;
 if(entry.state!=='control')return [];
 return ['İhtiyacın tamamı stok ve beklenen girişlerle karşılanmıyor; kalan miktar için üretim önerisi hesaplanamadı.'];
}
