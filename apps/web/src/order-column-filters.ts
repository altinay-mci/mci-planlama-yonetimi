import type {PlanningOrder} from '@mci/core';
export type ColumnKey='date'|'due'|'customer'|'order'|'product'|'remaining'|'finished'|'semi'|'blank';
export type ColumnFilters=Record<ColumnKey,string[]|null>;
export const emptyColumnFilters=():ColumnFilters=>({date:null,due:null,customer:null,order:null,product:null,remaining:null,finished:null,semi:null,blank:null});
export const validColumnFilters=(v:unknown):v is ColumnFilters=>Boolean(v&&typeof v==='object'&&Object.keys(emptyColumnFilters()).every(k=>{const value=(v as any)[k];return (value===undefined&&['date','due','customer'].includes(k))||value===null||Array.isArray(value)&&value.every(x=>typeof x==='string')}));
export function matchesColumnFilters(order:PlanningOrder,filters:ColumnFilters,statuses:Record<string,string[]>,minimum:string,maximum:string){
 const values:Record<ColumnKey,string[]>={date:[order.date],due:[order.due],customer:[order.customer],order:[order.number],product:[order.code,order.customer],remaining:[String(order.remaining)],finished:statuses.finished??[],semi:statuses.semi??[],blank:statuses.blank??[]};
 const min=minimum.trim()?Number(minimum.replace(',','.')):null,max=maximum.trim()?Number(maximum.replace(',','.')):null;
 if(min!==null&&(!Number.isFinite(min)||order.remaining<min)||max!==null&&(!Number.isFinite(max)||order.remaining>max))return false;
 return (Object.keys(values) as ColumnKey[]).every(key=>filters[key]==null||values[key].some(value=>filters[key]!.includes(value)));
}
export type ProductionStage='finished'|'semi'|'blank';
export type StageCodeFilters=Record<ProductionStage,string[]|null>;
export type StageCodeQueries=Record<ProductionStage,string>;
export const emptyStageCodeFilters=():StageCodeFilters=>({finished:null,semi:null,blank:null});
export const emptyStageCodeQueries=():StageCodeQueries=>({finished:'',semi:'',blank:''});
export const validStageCodeFilters=(v:unknown):v is StageCodeFilters=>Boolean(v&&typeof v==='object'&&['finished','semi','blank'].every(k=>{const x=(v as any)[k];return x===null||Array.isArray(x)&&x.every(s=>typeof s==='string')}));
export const validStageCodeQueries=(v:unknown):v is StageCodeQueries=>Boolean(v&&typeof v==='object'&&['finished','semi','blank'].every(k=>typeof (v as any)[k]==='string'));
type StageItem={code:string;name:string;shortCode?:string;stage:string;bom:{code:string;quantity:number}[]};
export function buildOrderStageCodes(orders:PlanningOrder[],items:StageItem[],rows:{code:string;stage:string;allocations:{orderId:string;parent:string}[]}[]){
 const stages:ProductionStage[]=['finished','semi','blank'],index=new Map(items.map(i=>[i.code,i])),orderIndex=new Map(orders.map(o=>[o.id,o]));
 const result=new Map(orders.map(o=>[o.id,{finished:[] as string[],semi:[] as string[],blank:[] as string[]}]));
 for(const row of rows){if(!stages.includes(row.stage as ProductionStage))continue;for(const a of row.allocations){const order=orderIndex.get(a.orderId),target=result.get(a.orderId);if(!order||!target||row.stage==='finished'&&a.parent!==order.number)continue;const list=target[row.stage as ProductionStage];if(!list.includes(row.code))list.push(row.code);}}
 const linkedCache=new Map<string,StageItem[]>();
 for(const o of orders){let linked=linkedCache.get(o.code);if(!linked){const seen=new Set<string>(),found:StageItem[]=[];const visit=(code:string)=>{if(seen.has(code))return;seen.add(code);const item=index.get(code);if(!item)return;found.push(item);item.bom.forEach(b=>visit(b.code))};visit(o.code);linked=found;linkedCache.set(o.code,linked);}const target=result.get(o.id)!;for(const stage of stages)if(!target[stage].length)target[stage]=linked.filter(i=>i.stage===stage).map(i=>i.code);}
 return result;
}
export function matchesStageCodes(codes:Record<ProductionStage,string[]>,filters:StageCodeFilters,queries:StageCodeQueries,items:Map<string,{name:string;shortCode?:string}>){
 const normalize=(s:string)=>s.trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');
 return (['finished','semi','blank'] as const).every(stage=>{const query=normalize(queries[stage]);if(filters[stage]===null&&!query)return true;return codes[stage].some(code=>{if(filters[stage]!==null&&!filters[stage]!.includes(code))return false;const item=items.get(code);return !query||normalize([code,item?.shortCode??'',item?.name??''].join(' ')).includes(query)})});
}
