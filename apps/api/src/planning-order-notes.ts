type Row=Record<string,unknown>;
const key=(type:unknown,kind:unknown,series:unknown,number:unknown)=>JSON.stringify([Number(type),Number(kind),String(series??''),Number(number)]);
/** Evrak açıklamaları are shared by all lines of the same order document. */
export function orderDocumentNotes(rows:Row[]){
 const notes=new Map<string,string>();
 for(const r of rows){
  const id=key(r.egk_hareket_tip,r.egk_evr_tip,r.egk_evr_seri,r.egk_evr_sira);
  const text=Array.from({length:10},(_,n)=>String(r['egk_evracik'+(n+1)]??'').trim()).filter(Boolean).join('\n');
  if(notes.has(id)&&notes.get(id)!==text)throw Error('Aynı sipariş evrakı için birden fazla farklı evrak açıklaması bulundu.');
  notes.set(id,text);
 }
 return (order:Row)=>notes.get(key(order.sip_tip,order.sip_cins,order.sip_evrakno_seri,order.sip_evrakno_sira))??'';
}
