// Read model only: allocations are planning suggestions, never Mikro reservations.
const key=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toLowerCase();
const positive=(v:unknown)=>Math.max(0,Number(v)||0);
const validDate=(v:unknown)=>/^20\d\d-\d\d-\d\d$/.test(String(v))?String(v):null;
export function orderTracking(snapshot:any,series:string,sequence:number,customer:string,scope:{firm:number;branch:number;kind:number;year?:number;finishedOnly?:boolean}){
 const rows=new Map<string,any>((snapshot.rows??[]).map((r:any)=>[r.code,r]));
 const items=new Map<string,any>((snapshot.items??[]).map((i:any)=>[i.code,i]));
 const stage=(code:string)=>items.get(code)?.stage??rows.get(code)?.stage??'finished';
 const supplies:any[]=snapshot.supplies??[];
 // Explicit link quantities share one capacity across every order, before filtering.
 const capacities=new Map(supplies.map(s=>[s.id+'\0'+s.code,positive(s.quantity)]));
 const links=new Map<string,number>();
 for(const order of snapshot.orders??[]){
  if(order.issue)continue;
  const allocation=rows.get(order.code)?.allocations.find((a:any)=>key(a.orderId)===key(order.id)&&a.parent===order.number);
  let needed=Math.max(0,positive(order.remaining)-positive(allocation?.stock));
  for(const supply of supplies.filter(s=>s.code===order.code)){
   const linked=(supply.orderLinks??[]).filter((l:any)=>key(l.orderId)===key(order.id)).reduce((n:number,l:any)=>n+positive(l.quantity),0);
   const capacityKey=supply.id+'\0'+supply.code;
   const quantity=Math.min(needed,linked,capacities.get(capacityKey)??0);
   if(quantity>0){links.set(key(order.id)+'\0'+capacityKey,quantity);capacities.set(capacityKey,(capacities.get(capacityKey)??0)-quantity);needed-=quantity;}
  }
 }
 const orders=(snapshot.orders??[]).filter((o:any)=>(!scope.finishedOnly||o.stockKind===4||(o.stockKind===undefined&&items.get(o.code)?.stage==='finished'))&&o.series===series&&o.sequence===sequence&&o.customerCode===customer&&o.firm===scope.firm&&o.branch===scope.branch&&o.kind===scope.kind&&(!scope.year||Number(String(o.date).slice(0,4))===scope.year));
 const lines=orders.map((o:any)=>{
  const row=rows.get(o.code),a=row?.allocations.find((v:any)=>key(v.orderId)===key(o.id)&&v.parent===o.number);
  const item=items.get(o.code),available=item?.physicalStock??item?.stock;
  const currentStock=Number.isFinite(available)&&/^(ADET|AD|PCS)$/i.test(item?.unit?.trim()??'')?available:null;
  const stock=o.issue||!a?null:Math.min(positive(o.remaining),positive(a?.stock));
  const relatedCodes=new Set([o.code,...[...rows.values()].filter(r=>r.grossAllocations?.some((g:any)=>key(g.orderId)===key(o.id))).map(r=>r.code)]);
  // Follow the recipe even when stock covers demand and no lower-stage allocation was generated.
  const queue=[...relatedCodes];
  for(let n=0;n<queue.length;n++)for(const child of items.get(queue[n])?.bom??[]){
   if(!relatedCodes.has(child.code)){relatedCodes.add(child.code);queue.push(child.code);}
  }
  const jobs=supplies.filter(s=>s.kind!=="Satın alma"&&relatedCodes.has(s.code)&&['finished','semi'].includes(stage(s.code))).map(s=>{
   const linked=(s.orderLinks??[]).some((l:any)=>key(l.orderId)===key(o.id));
   return {job:s.id,code:s.code,productName:items.get(s.code)?.shortCode||rows.get(s.code)?.shortCode||s.code,stage:stage(s.code),linked,allocated:links.get(key(o.id)+'\0'+s.id+'\0'+s.code)??0,remaining:positive(s.quantity),due:validDate(s.due),status:s.status,kind:s.kind,
    departures:(s.departures??[]).map((d:any)=>({id:d.id,date:d.date,quantity:d.quantity,unit:d.unit,contractor:d.contractorName||d.contractorCode||'Firma belirtilmemiş',days:d.days})),
    materialShortages:(snapshot.materialCommitments??[]).filter((m:any)=>m.job===s.id&&m.output===s.code&&m.shortage>0).map((m:any)=>({code:m.code,quantity:m.shortage}))};
  }).sort((a,b)=>Number(b.linked)-Number(a.linked)||String(a.due??'').localeCompare(String(b.due??'')));
  const linked=jobs.filter(j=>j.linked&&j.code===o.code),production=linked.filter(j=>!j.departures.length).reduce((n,j)=>n+j.allocated,0),outsourced=linked.filter(j=>j.departures.length).reduce((n,j)=>n+j.allocated,0);
  const uncovered=stock===null?null:Math.max(0,o.remaining-stock-production-outsourced);
  // Show product departures independently of reservations; one movement can appear under multiple outputs.
  const departureCount=new Set(jobs.flatMap(j=>j.departures.map((d:any,i:number)=>d.id?key(d.id):j.job+'\0'+i))).size;
  const productProduction=jobs.filter(j=>j.code===o.code&&!j.departures.length).reduce((n,j)=>n+j.remaining,0);
  const semiProduction=jobs.filter(j=>j.stage==='semi'&&!j.departures.length).reduce((n,j)=>n+j.remaining,0);
  const semiItems=[...relatedCodes].filter(code=>stage(code)==='semi').map(code=>items.get(code));
  const semiStock=semiItems.length&&semiItems.every(i=>i&&Number.isFinite(i.stock)&&/^(ADET|AD|PCS)$/i.test(i.unit?.trim()??''))
   ?semiItems.reduce((total,i)=>total+positive(i.stock),0):null;
  const reasons:string[]=[];
  if(departureCount>0)reasons.push('Ürüne ait fason çıkışı var; çıkış miktarları satır detayında gösterilir.');
  if(o.issue)reasons.push(o.issue);
  if(stock!==null&&stock>=o.remaining)reasons.push('Stoktan karşılanabilir; depo hazırlığı ayrıca doğrulanmalı.');
  else{
   if(!linked.length)reasons.push(jobs.length?'Ürün veya alt ürünlerinde iş emri var; bu siparişle bağlantısı doğrulanmadı.':'Siparişe bağlı açık iş emri bulunamadı.');
   if(outsourced>0)reasons.push('Fason çıkışı var; dönüş miktarı ve tarihi doğrulanmalı.');
   if(linked.some(j=>j.materialShortages.length))reasons.push('Bağlı iş emrinde malzeme eksikliği var.');
   if(uncovered&&uncovered>0)reasons.push('Kalan miktarın bir bölümü için üretim bağlantısı gerekli.');
   if(positive(a?.uncoated)>0)reasons.push('Kaplamasız malzeme mevcut; bitmiş ürün stoğu değildir.');
   reasons.push(...(row?.issues??[]));
  }
  return {id:o.id,line:o.line,code:o.code,shortName:row?.shortCode??o.shortName??'',name:row?.name??o.name??'',quantity:o.quantity,delivered:o.delivered,remaining:o.remaining,due:validDate(o.due),stock,currentStock,semiStock,production,productProduction,semiProduction,outsourced,departureCount,uncovered,reasons:[...new Set(reasons)],jobs};
 }).sort((a:any,b:any)=>a.line-b.line);
 return {loaded:true,readAt:snapshot.readAt,lines,summary:{total:lines.length,ready:lines.filter((l:any)=>l.stock!==null&&l.stock>=l.remaining).length,production:lines.filter((l:any)=>l.semiProduction>0).length,outsourced:lines.filter((l:any)=>l.departureCount>0).length,unlinked:lines.filter((l:any)=>l.uncovered===null||l.uncovered>0).length}};
}
