export const orderColumns=[
 {id:'order',label:'Sipariş / Termin',width:130,min:110,max:320},
 {id:'product',label:'Müşteri / Ürün',width:300,min:190,max:600},
 {id:'remaining',label:'Kalan',width:80,min:65,max:180},
 {id:'finished',label:'Mamul',width:160,min:130,max:420},
 {id:'semi',label:'Yarı mamul',width:160,min:130,max:420},
 {id:'blank',label:'Blank',width:160,min:130,max:420}
] as const;
export type OrderColumnId=typeof orderColumns[number]['id'];
export type OrderViewPreferences={version:1;visible:OrderColumnId[];widths:Record<OrderColumnId,number>};
export function defaultOrderView():OrderViewPreferences{return {version:1,visible:orderColumns.map(c=>c.id),widths:Object.fromEntries(orderColumns.map(c=>[c.id,c.width])) as Record<OrderColumnId,number>}}
export function validOrderView(v:unknown):v is OrderViewPreferences{
 if(!v||typeof v!=='object')return false;const p=v as any;
 return Object.keys(p).every(k=>['version','visible','widths'].includes(k))&&p.version===1&&Array.isArray(p.visible)&&p.visible.includes('product')&&new Set(p.visible).size===p.visible.length&&p.visible.every((id:unknown)=>orderColumns.some(c=>c.id===id))&&p.widths&&typeof p.widths==='object'&&Object.keys(p.widths).length===orderColumns.length&&orderColumns.every(c=>Number.isInteger(p.widths[c.id])&&p.widths[c.id]>=c.min&&p.widths[c.id]<=c.max);
}
export function clampOrderWidth(id:OrderColumnId,width:number){const c=orderColumns.find(c=>c.id===id)!;return Math.max(c.min,Math.min(c.max,Math.round(width)))}
