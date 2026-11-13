export type PlanningStage='finished'|'semi'|'blank'|'raw';
export type PlanningItem={code:string;name:string;shortCode?:string;unit:string;stage:PlanningStage;stock:number;minimum:number;minimumStock?:number;issues:string[];bom:{code:string;quantity:number}[]};
export type PlanningOrder={id:string;number:string;customer:string;code:string;date:string;due:string;quantity:number;delivered:number;remaining:number;notes?:string;issue?:string};
export type PlanningSupply={id:string;code:string;quantity:number;due:string;kind:string;orderIds?:string[];materials?:{code:string;quantity:number}[];departures?:{id:string;job:string;date:string;code:string;name:string;quantity:number;unit:string;days:number;contractorCode?:string;contractorName?:string;series:string;number:number;line:number}[]};
export type PlanningInput={items:PlanningItem[];orders:PlanningOrder[];supplies:PlanningSupply[];quantities?:Record<string,number>};
type Demand={orderId:string;due:string;quantity:number;parent:string};
export type PlanningAllocation=Demand&{code:string;stock:number;incoming:number;incomingSources:(PlanningSupply&{allocated:number})[];planned:number;net:number;proposal:number};
export type PlanningResultRow=PlanningItem&{stockReplenishment?:number;demand:number;stockUsed:number;incomingUsed:number;net:number;suggested:number;proposal:number;surplus:number;uncovered:number;allocations:PlanningAllocation[];supplies:PlanningSupply[]};
const round=(v:number)=>Math.round(v*1e8)/1e8;
// Topological processing means all parent demands arrive before a shared component is planned.
// Filters belong to the view; always give this function the complete open-order set.
export function calculateRequirements(input:PlanningInput){
 const baseItems=new Map(input.items.map(i=>[i.code,i]));const accepted:PlanningSupply[]=[];const invalid=new Map<string,string>();
 for(const supply of input.supplies){const reaches=(code:string,target:string,seen=new Set<string>()):boolean=>{if(code===target)return true;if(seen.has(code))return false;seen.add(code);return [...(baseItems.get(code)?.bom??[]),...accepted.filter(s=>s.code===code).flatMap(s=>s.materials??[])].some(b=>reaches(b.code,target,seen))};if(supply.materials?.some(m=>reaches(m.code,supply.code))){invalid.set(supply.code,'İş emrinin malzeme bağlantısı döngü oluşturuyor; kontrol gerekli: '+supply.id);continue}accepted.push(supply)}
 input={...input,supplies:accepted,items:input.items.map(i=>invalid.has(i.code)?{...i,issues:[...i.issues,invalid.get(i.code)!]}:i)};
 const items=new Map(input.items.map(i=>[i.code,i]));const demands=new Map<string,Demand[]>();const results:PlanningResultRow[]=[];const errors:{code:string;message:string}[]=[];
 const add=(code:string,d:Demand)=>demands.set(code,[...(demands.get(code)??[]),d]);
 const orders=[...input.orders].sort((a,b)=>a.due.localeCompare(b.due)||a.quantity-b.quantity||a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 const priority=new Map(orders.map((o,n)=>[o.id,n]));
 for(const o of orders){if(o.issue){errors.push({code:o.code,message:o.number+': '+o.issue});continue}if(o.remaining>0)add(o.code,{orderId:o.id,due:o.due,quantity:o.remaining,parent:o.number})}
 const materialEdges=(code:string)=>input.supplies.filter(s=>s.code===code).flatMap(s=>s.materials??[]);
 const children=(code:string)=>[...new Set([...(items.get(code)?.bom??[]),...materialEdges(code)].map(b=>b.code))];
 const reachable=new Set<string>();const active=new Set<string>();
 function visit(code:string){if(active.has(code))throw new Error('Döngüsel reçete: '+code);if(reachable.has(code))return;active.add(code);const item=items.get(code);if(item)for(const child of children(code))visit(child);active.delete(code);reachable.add(code)}
 for(const code of demands.keys())visit(code);for(const supply of input.supplies)if(supply.materials?.length)visit(supply.code);
 const parents=new Map([...reachable].map(c=>[c,0]));for(const code of reachable)for(const child of children(code))parents.set(child,(parents.get(child)??0)+1);
 const queue=[...reachable].filter(c=>parents.get(c)===0).sort();
 while(queue.length){const code=queue.shift()!;const item=items.get(code);const ds=(demands.get(code)??[]).sort((a,b)=>a.due.localeCompare(b.due)||(priority.get(a.orderId)??0)-(priority.get(b.orderId)??0)||a.parent.localeCompare(b.parent));
  if(!item){if(ds.length)errors.push({code,message:'Stok kartı bulunamadı.'});continue}
  const supplies=input.supplies.filter(s=>s.code===code&&s.quantity>0).sort((a,b)=>a.due.localeCompare(b.due)||a.id.localeCompare(b.id));
  const supplyBalances=supplies.map(s=>({...s,remaining:s.quantity}));
  let stock=Math.max(0,item.stock),incoming=supplies.reduce((n,s)=>n+s.quantity,0),planned=0;const allocations:PlanningAllocation[]=[];
  const row:PlanningResultRow={...item,demand:0,stockUsed:0,incomingUsed:0,net:0,suggested:0,proposal:0,surplus:0,uncovered:0,allocations,supplies};
  for(const d of ds){const usedStock=Math.min(stock,d.quantity);stock=round(stock-usedStock);const usedIncoming=Math.min(incoming,d.quantity-usedStock);incoming=round(incoming-usedIncoming);const usedPlanned=Math.min(planned,d.quantity-usedStock-usedIncoming);planned=round(planned-usedPlanned);const net=round(d.quantity-usedStock-usedIncoming-usedPlanned);
   const incomingSources:(PlanningSupply&{allocated:number})[]=[];let toAllocate=usedIncoming;
   for(const supply of supplyBalances){if(toAllocate<=1e-8)break;const allocated=round(Math.min(supply.remaining,toAllocate));if(allocated<=0)continue;supply.remaining=round(supply.remaining-allocated);toAllocate=round(toAllocate-allocated);incomingSources.push({id:supply.id,code:supply.code,quantity:supply.quantity,due:supply.due,kind:supply.kind,departures:supply.departures,allocated});}
   let proposal=0;
   allocations.push({...d,code,stock:usedStock,incoming:usedIncoming,incomingSources,planned:usedPlanned,net,proposal});row.demand+=d.quantity;row.stockUsed+=usedStock;row.incomingUsed+=usedIncoming;row.net+=net;row.proposal+=proposal;
  }
  row.stockReplenishment=item.stage==='blank'&&ds.length?round(Math.max(0,(item.minimumStock??0)-stock-incoming)):0;
  row.net=round(row.net+row.stockReplenishment);
  if((row.net>1e-7||input.quantities?.[code]!==undefined)&&ds.length&&!item.issues.length){row.suggested=row.net<=1e-7?0:item.stage==='raw'?round(row.net):Math.ceil(Math.max(round(row.net),item.minimum));row.proposal=input.quantities?.[code]??row.suggested;if(!Number.isFinite(row.proposal)||row.proposal<0||item.stage!=='raw'&&!Number.isInteger(row.proposal))throw new Error('Geçersiz plan miktarı: '+code);row.surplus=round(Math.max(0,row.proposal-row.net));row.uncovered=round(Math.max(0,row.net-row.proposal));
   let excess=row.surplus+(row.stockReplenishment??0),remaining=row.proposal;for(const a of allocations){if(a.net<=1e-7&&excess<=1e-7)continue;a.proposal=round(Math.min(remaining,a.net+excess));remaining=round(remaining-a.proposal);excess=0;if(a.proposal>0)for(const b of item.bom)add(b.code,{orderId:a.orderId,due:a.due,quantity:round(a.proposal*b.quantity),parent:code})}
  }
  // Existing job materials remain required even when its output covers a sales order.
  for(const supply of supplies){if(!supply.materials?.length)continue;let assigned=0;for(const a of allocations){const share=a.incomingSources.filter(source=>source.id===supply.id).reduce((n,source)=>n+source.allocated,0);if(share<=0)continue;assigned+=share;for(const material of supply.materials)add(material.code,{orderId:a.orderId,parent:code,due:a.due,quantity:round(material.quantity*share/supply.quantity)})}const remainder=round(Math.max(0,supply.quantity-assigned));if(remainder>1e-8)for(const material of supply.materials)add(material.code,{orderId:'job:'+supply.id,parent:code,due:supply.due,quantity:round(material.quantity*remainder/supply.quantity)})}
  for(const k of ['demand','stockUsed','incomingUsed','net','proposal','surplus'] as const)row[k]=round(row[k]);
  if(ds.length){results.push(row);for(const message of item.issues)errors.push({code,message});}
  for(const child of children(code)){parents.set(child,parents.get(child)!-1);if(parents.get(child)===0)queue.push(child)}
 }
 return {orders,rows:results,errors};
}
