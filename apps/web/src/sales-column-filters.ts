import {salesColumns,type SalesColumnId} from '../../../packages/core/src/sales-view-preferences';
import {planningNumber as fmt} from './planning-snapshot';
import {salesStates} from './SalesStatus';
import type {salesOrderRows} from './sales-order-model';
type Entry=ReturnType<typeof salesOrderRows>[number];
type Range={min:string;max:string};
export type SalesFilters={values:Partial<Record<SalesColumnId,string[]|null>>;ranges:Partial<Record<SalesColumnId,Range>>;departureFrom:string;departureTo:string;days:Range;percent:Range;operations:string[]|null};
export const emptySalesFilters=():SalesFilters=>({values:{},ranges:{},departureFrom:'',departureTo:'',days:{min:'',max:''},percent:{min:'',max:''},operations:null});
export const salesNumberColumns:SalesColumnId[]=['quantity','delivered','remaining','finished','semi','fason','production'];
export function validSalesFilters(v:unknown):v is SalesFilters{const f=v as SalesFilters;if(!f||typeof f!=='object'||!f.values||!f.ranges)return false;const range=(r:any)=>r&&typeof r.min==='string'&&typeof r.max==='string';return Object.entries(f.values).every(([k,v])=>salesColumns.some(c=>c.id===k)&&(v===null||Array.isArray(v)&&v.every(s=>typeof s==='string')))&&Object.entries(f.ranges).every(([k,v])=>salesNumberColumns.includes(k as SalesColumnId)&&range(v))&&typeof f.departureFrom==='string'&&typeof f.departureTo==='string'&&range(f.days)&&range(f.percent)&&(f.operations==null||Array.isArray(f.operations)&&f.operations.every(v=>typeof v==='string'));}
export const istanbulDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
export const salesDate=(v:string)=>v?v.slice(0,10).split('-').reverse().join('.'):'—';
export function departureDays(date:string,today=istanbulDay()):number|null{const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;if(!valid(date)||!valid(today)||date>today)return null;return Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000);}
export function salesDepartures(e:Entry,today=istanbulDay()){const seen=new Set<string>();return e.fasonSources.flatMap(s=>(s.departures??[]).filter(d=>{const key=s.id+':'+d.id;if(seen.has(key))return false;seen.add(key);return true}).map(d=>({...d,job:s.id,days:departureDays(d.date,today)}))).sort((a,b)=>a.date.localeCompare(b.date)||a.job.localeCompare(b.job));}
export function salesProgress(e:Entry,progress:Map<string,any>):number|null{if(!e.production.length)return null;let total=0,weighted=0;for(const s of e.production){const p=progress.get(s.id+'\0'+s.code)?.progress?.percent;if(typeof p!=='number'||!Number.isFinite(p))return null;total+=s.allocated;weighted+=Math.max(0,Math.min(100,p))*s.allocated;}return total>0?Math.floor(weighted/total*10)/10:null;}
export function salesFilterCell(e:Entry,id:SalesColumnId,progress:Map<string,any>,today=istanbulDay()){
 const number=id==='quantity'?e.order.quantity:id==='delivered'?e.order.delivered:id==='remaining'?e.order.remaining:id==='finished'?e.ready:id==='semi'?e.semiStock:id==='fason'?e.fason:id==='production'?e.producing:null;
 let key='',label='';
 if(id==='order')key=label=e.order.number;
 else if(id==='due'){key=e.order.due;label=salesDate(key);}
 else if(id==='customer')key=label=e.order.customer.replace(/^\s*\d+(?:\.\d+)+\s*[·•]\s*/u,'');
 else if(id==='product'){key=e.order.code;label=e.order.code+(e.product?.shortCode?' · '+e.product.shortCode:'');}
 else if(id==='status'){key=e.state;label=salesStates[e.state]??e.state;}
 else if(id==='fason'){key=String(e.fason);label=fmt(e.fason)+' adet';}
 else if(id==='production'){key=String(e.producing);label=fmt(e.producing)+' adet';}
 else {key=String(number);label=fmt(number)+(id==='semi'&&e.uncoatedUsed>0?' · Kaplamasız '+fmt(e.uncoatedUsed):'');}
 return {key,label,number,sort:number??key};
}
const inRange=(n:number|null,r:Range|undefined)=>{if(!r)return true;for(const [key,value] of Object.entries(r)){if(!value.trim())continue;const limit=Number(value.replace(',','.'));if(n===null||!Number.isFinite(n)||!Number.isFinite(limit)||key==='min'&&n<limit||key==='max'&&n>limit)return false;}return true;};
export function salesColumnActive(f:SalesFilters,id:SalesColumnId){return f.values[id]!=null||!!(f.ranges[id]?.min||f.ranges[id]?.max)||(id==='fason'&&!!(f.departureFrom||f.departureTo||f.days.min||f.days.max))||(id==='production'&&(!!(f.percent.min||f.percent.max)||f.operations!=null));}
export function filterSalesRows(rows:Entry[],filters:SalesFilters,sort:{key:SalesColumnId|null;direction:'asc'|'desc'},progress:Map<string,any>,today=istanbulDay()){
 const result=rows.filter(e=>salesColumns.every(({id})=>{const c=salesFilterCell(e,id,progress,today),values=filters.values[id];if(values!=null&&!values.includes(c.key)||!inRange(c.number,filters.ranges[id]))return false;
 if(id==='fason'&&(filters.departureFrom||filters.departureTo||filters.days.min||filters.days.max)){if(!salesDepartures(e,today).some(d=>(!filters.departureFrom||d.date>=filters.departureFrom)&&(!filters.departureTo||d.date<=filters.departureTo)&&inRange(d.days,filters.days)))return false;}
 if(id==='production'&&(!inRange(salesProgress(e,progress),filters.percent)||filters.operations!=null&&!e.production.some(s=>filters.operations!.includes(progress.get(s.id+'\0'+s.code)?.currentOperation))))return false;return true;}));
 if(sort.key){const id=sort.key;result.sort((a,b)=>{const x=salesFilterCell(a,id,progress,today).sort,y=salesFilterCell(b,id,progress,today).sort;const n=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'tr',{numeric:true});return (sort.direction==='asc'?n:-n)||a.order.id.localeCompare(b.order.id);});}return result;
}
