export const salesColumns=[
 {id:'order',label:'Sipariş',width:130,min:100,max:360},
 {id:'due',label:'Termin',width:110,min:95,max:240},
 {id:'customer',label:'Müşteri',width:380,min:180,max:1000},
 {id:'product',label:'Ürün / Sipariş kodu',width:310,min:180,max:650},
 {id:'quantity',label:'Sipariş miktarı',width:90,min:75,max:220},
 {id:'delivered',label:'Sevk edilen',width:80,min:65,max:220},
 {id:'remaining',label:'Kalan',width:85,min:65,max:220},
 {id:'finished',label:'Mamul stoğu',width:100,min:85,max:320},
 {id:'semi',label:'Yarı mamul stoğu',width:120,min:95,max:360},
 {id:'fason',label:'Fason miktarı',width:180,min:130,max:500},
 {id:'production',label:'Üretim / İlerleme',width:260,min:170,max:700},
 {id:'status',label:'Durum',width:220,min:180,max:420}
] as const;
export type SalesColumnId=typeof salesColumns[number]['id'];
export type SalesViewPreferences={version:1;visible:SalesColumnId[];widths:Record<SalesColumnId,number>};
export function defaultSalesView():SalesViewPreferences{return {version:1,visible:salesColumns.map(c=>c.id),widths:Object.fromEntries(salesColumns.map(c=>[c.id,c.width])) as Record<SalesColumnId,number>}}
export function validSalesView(value:unknown):value is SalesViewPreferences{
 if(!value||typeof value!=='object')return false;const p=value as SalesViewPreferences;
 return Object.keys(p).every(k=>['version','visible','widths'].includes(k))&&p.version===1&&Array.isArray(p.visible)&&p.visible.length>0&&new Set(p.visible).size===p.visible.length&&p.visible.every(id=>salesColumns.some(c=>c.id===id))&&!!p.widths&&typeof p.widths==='object'&&Object.keys(p.widths).length===salesColumns.length&&salesColumns.every(c=>Number.isInteger(p.widths[c.id])&&p.widths[c.id]>=c.min&&p.widths[c.id]<=c.max);
}
export function clampSalesWidth(id:SalesColumnId,width:number){const c=salesColumns.find(c=>c.id===id)!;return Math.max(c.min,Math.min(c.max,Math.round(width)))}
