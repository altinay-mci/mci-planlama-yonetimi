export const orderColumns=[
 {id:'product',label:'Ürün / üretim detayı',width:540,min:190,max:700},
 {id:'remaining',label:'Kalan',width:160,min:65,max:240},
 {id:'finished',label:'Stoktan karşılanabilir',width:180,min:130,max:420},
 {id:'semi',label:'Yarı mamul stok',width:160,min:130,max:420},
 {id:'semiProduction',label:'Yarı mamul üretimi',width:170,min:130,max:420},
 {id:'outsourcing',label:'Fason çıkışları',width:170,min:130,max:420},
 {id:'pending',label:'Planlama bekleyen',width:160,min:100,max:420},
 {id:'due',label:'Termin',width:150,min:100,max:240},
 {id:'date',label:'Sipariş tarihi',width:120,min:100,max:240},
 {id:'order',label:'Sipariş / Satır',width:130,min:110,max:320},
 {id:'customer',label:'Müşteri',width:270,min:170,max:700},
 {id:'blank',label:'Blank',width:160,min:130,max:420}
] as const;
export type OrderColumnId=typeof orderColumns[number]['id'];
export type OrderViewPreferences={version:1;visible:OrderColumnId[];widths:Record<OrderColumnId,number>};
export function defaultOrderView():OrderViewPreferences{return {version:1,visible:orderColumns.slice(0,8).map(c=>c.id),widths:Object.fromEntries(orderColumns.map(c=>[c.id,c.width])) as Record<OrderColumnId,number>}}
export function validOrderView(v:unknown):v is OrderViewPreferences{
 if(!v||typeof v!=='object')return false;const p=v as any;
 return Object.keys(p).every(k=>['version','visible','widths'].includes(k))&&p.version===1&&Array.isArray(p.visible)&&p.visible.length>0&&new Set(p.visible).size===p.visible.length&&p.visible.every((id:unknown)=>orderColumns.some(c=>c.id===id))&&p.widths&&typeof p.widths==='object'&&Object.keys(p.widths).length===orderColumns.length&&orderColumns.every(c=>Number.isInteger(p.widths[c.id])&&p.widths[c.id]>=c.min&&p.widths[c.id]<=c.max);
}
export function clampOrderWidth(id:OrderColumnId,width:number){const c=orderColumns.find(c=>c.id===id)!;return Math.max(c.min,Math.min(c.max,Math.round(width)))}

/** Upgrade saved six/nine-column layouts without discarding personal widths or hidden fields. */
export function upgradeOrderView(value:unknown):OrderViewPreferences{
 if(validOrderView(value))return value;const v=value as any,d=defaultOrderView();
 const old=['date','due','order','customer','product','remaining','finished','semi','blank'];if(!v||v.version!==1||!Array.isArray(v.visible)||!v.visible.length||!v.widths||!v.visible.every((id:string)=>old.includes(id))||!['order','product','remaining','finished','semi','blank'].every(id=>Number.isInteger(v.widths[id])))return d;
 return {version:1,visible:orderColumns.filter(c=>v.visible.length===9?d.visible.includes(c.id):['semiProduction','outsourcing','pending'].includes(c.id)||v.visible.includes(c.id)).map(c=>c.id),widths:Object.fromEntries(orderColumns.map(c=>[c.id,clampOrderWidth(c.id,v.widths[c.id]??c.width)])) as Record<OrderColumnId,number>};
}
