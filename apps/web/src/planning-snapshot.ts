/** Older saved planning results contain metadata-only items. Unknown stock stays unknown. */
export function normalizePlanningSnapshot(value:any){
 if(!value?.loaded)return value;
 const rows=(Array.isArray(value.rows)?value.rows:[]).map((r:any)=>({...r,bom:Array.isArray(r.bom)?r.bom:[],issues:Array.isArray(r.issues)?r.issues:[],supplies:Array.isArray(r.supplies)?r.supplies:[],allocations:(Array.isArray(r.allocations)?r.allocations:[]).map((a:any)=>({...a,incomingSources:Array.isArray(a.incomingSources)?a.incomingSources:[]}))}));
 const byCode=new Map<string,any>(rows.map((r:any)=>[r.code,r]));let missing=0;
 const items=(Array.isArray(value.items)?value.items:[]).map((i:any)=>{const row=byCode.get(i.code);const merged={...row,...i};const stock=typeof i.stock==='number'?i.stock:typeof row?.stock==='number'?row.stock:null;const bom=Array.isArray(i.bom)?i.bom:row?.bom;const incomplete=stock===null||!Array.isArray(bom);if(incomplete)missing++;return {...merged,stock,bom:bom??[],issues:[...(Array.isArray(i.issues)?i.issues:row?.issues??[]),...(incomplete?['Yerel kopyada stok/reçete ayrıntısı yok.']:[])],cacheIncomplete:incomplete}});
 return {...value,items,rows,orders:Array.isArray(value.orders)?value.orders:[],errors:Array.isArray(value.errors)?value.errors:[],warnings:Array.isArray(value.warnings)?value.warnings:[],cacheIncompleteItems:missing};
}
export function planningNumber(value:unknown,digits=5){return typeof value==='number'&&Number.isFinite(value)?value.toLocaleString('tr-TR',{maximumFractionDigits:digits}):'—'}
