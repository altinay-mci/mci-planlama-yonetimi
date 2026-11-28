export type PlanningStage='finished'|'semi'|'blank'|'raw';
export type PlanningItem={code:string;name:string;shortCode?:string;imported?:boolean;unit:string;stage:PlanningStage;procurementType?:'manufactured'|'purchased';stock:number;minimum:number;minimumStock?:number;issues:string[];bom:{code:string;quantity:number}[]};
export type PlanningOrder={id:string;number:string;customer:string;code:string;date:string;due:string;quantity:number;delivered:number;remaining:number;notes?:string;issue?:string};
export type PlanningSupply={id:string;code:string;quantity:number;due:string;kind:string;status?:number;orderIds?:string[];materials?:{code:string;quantity:number}[];departures?:{id:string;job:string;date:string;code:string;name:string;quantity:number;unit:string;days:number;contractorCode?:string;contractorName?:string;series:string;number:number;line:number}[]};
export type PlanningInput={items:PlanningItem[];orders:PlanningOrder[];supplies:PlanningSupply[];quantities?:Record<string,number>};
export type PlanningGrossDemand={orderId:string;due:string;quantity:number;parent:string};
export type PlanningAllocation=PlanningGrossDemand&{code:string;stock:number;incoming:number;incomingSources:(PlanningSupply&{allocated:number})[];uncoated?:number;uncoatedSources?:{code:string;quantity:number;allocated:number}[];planned:number;net:number;proposal:number};
export type PlanningResultRow=PlanningItem&{purchaseNeed?:number;stockReplenishment?:number;grossDemand:number;grossAllocations:PlanningGrossDemand[];upperCovered:number;reservedStock:number;reservedIncoming:number;materialShortage:number;usedAsUncoated:number;uncoatedUsed:number;uncoatedStocks:{code:string;stock:number;factor:number}[];orderDemand:number;orderNet:number;planNet:number;demand:number;stockUsed:number;incomingUsed:number;productionNeed:number;net:number;suggested:number;proposal:number;surplus:number;uncovered:number;allocations:PlanningAllocation[];supplies:PlanningSupply[]};
const round=(v:number)=>Math.round(v*1e8)/1e8;
const positive=(v:number)=>Math.max(0,round(v));
const isUncoated=(i:PlanningItem)=>i.procurementType!=='purchased'&&i.stage==='finished'&&(/kaplamasız|\bBF\b/i.test(i.name)||/^18[0234]\d{3}0\d/.test(i.code));

// Gross sales demand is independent of stock/jobs. Effective demand travels only below
// uncovered NEW production; pending materials of an existing job reserve resources once.
export function calculateRequirements(source:PlanningInput){
 const purchased=new Set(source.items.filter(i=>i.procurementType==='purchased').map(i=>i.code));
 const original:PlanningInput={...source,items:source.items.map(i=>purchased.has(i.code)?{...i,bom:[]}:i),supplies:source.supplies.filter(s=>!purchased.has(s.code)||s.kind==='Satın alma')};
 const baseItems=new Map(original.items.map(i=>[i.code,i]));
 const accepted:PlanningSupply[]=[],invalid=new Map<string,string>();
 for(const supply of original.supplies){
  const reaches=(code:string,target:string,seen=new Set<string>()):boolean=>{if(code===target)return true;if(seen.has(code))return false;seen.add(code);return [...(baseItems.get(code)?.bom??[]),...accepted.filter(s=>s.code===code).flatMap(s=>s.materials??[])].some(b=>reaches(b.code,target,seen));};
  if(supply.materials?.some(m=>reaches(m.code,supply.code))){invalid.set(supply.code,'İş emrinin malzeme bağlantısı döngü oluşturuyor; kontrol gerekli: '+supply.id);continue;}
  accepted.push(supply);
 }
 const input={...original,supplies:accepted,items:original.items.map(i=>invalid.has(i.code)?{...i,issues:[...i.issues,invalid.get(i.code)!]}:i)};
 const items=new Map(input.items.map(i=>[i.code,i]));
 const orders=[...input.orders].sort((a,b)=>a.due.localeCompare(b.due)||a.quantity-b.quantity||a.date.localeCompare(b.date)||a.number.localeCompare(b.number,'tr',{numeric:true})||a.id.localeCompare(b.id));
 const priority=new Map(orders.map((o,n)=>[o.id,n]));
 const stock=new Map(input.items.map(i=>[i.code,Math.max(0,i.stock)]));
 const balances=new Map<string,(PlanningSupply&{remaining:number})[]>();
 for(const s of [...accepted].sort((a,b)=>a.due.localeCompare(b.due)||a.id.localeCompare(b.id))){if(s.quantity>0)balances.set(s.code,[...(balances.get(s.code)??[]),{...s,remaining:s.quantity}]);}
 const takeStock=(code:string,q:number)=>{const used=Math.min(stock.get(code)??0,positive(q));stock.set(code,positive((stock.get(code)??0)-used));return used;};
 const takeIncoming=(code:string,q:number)=>{const sources:(PlanningSupply&{allocated:number})[]=[];let remaining=positive(q);for(const s of balances.get(code)??[]){if(remaining<=1e-8)break;const allocated=Math.min(s.remaining,remaining);if(allocated<=0)continue;s.remaining=positive(s.remaining-allocated);remaining=positive(remaining-allocated);const {remaining:unused,...source}=s;sources.push({...source,allocated});}return {quantity:positive(q-remaining),sources};};
 const reservedStock=new Map<string,number>(),reservedIncoming=new Map<string,number>();
 const materialCommitments:{job:string;output:string;code:string;required:number;stock:number;incoming:number;shortage:number}[]=[];
 for(const s of [...accepted].sort((a,b)=>a.due.localeCompare(b.due)||a.id.localeCompare(b.id))){for(const m of s.materials??[]){if(items.get(m.code)?.stage==='raw'||items.get(m.code)?.procurementType==='purchased'||!items.has(m.code)||!(m.quantity>0))continue;const own=takeStock(m.code,m.quantity),incoming=takeIncoming(m.code,m.quantity-own).quantity;reservedStock.set(m.code,(reservedStock.get(m.code)??0)+own);reservedIncoming.set(m.code,(reservedIncoming.get(m.code)??0)+incoming);materialCommitments.push({job:s.id,output:s.code,code:m.code,required:m.quantity,stock:own,incoming,shortage:positive(m.quantity-own-incoming)});}}
 // An uncoated SKU is an alternative only when a single, verified BOM path proves
 // the same semi-finished product (or the coated product directly consumes it).
 const uncoatedBySemi=new Map<string,PlanningItem[]>();for(const b of input.items){if(isUncoated(b)&&b.bom.length===1&&b.bom[0].quantity>0){const code=b.bom[0].code;uncoatedBySemi.set(code,[...(uncoatedBySemi.get(code)??[]),b]);}}
 const alternatives=new Map<string,{code:string;factor:number}[]>();
 for(const i of input.items){if(i.procurementType==='purchased'||i.stage!=='finished'||isUncoated(i)||i.bom.length!==1)continue;const component=i.bom[0];if(!(component.quantity>0))continue;
  const direct=items.get(component.code);
  if(direct&&isUncoated(direct)){alternatives.set(i.code,[{code:direct.code,factor:component.quantity}]);continue;}
  if(direct?.stage!=='semi')continue;
  const candidates=[...(uncoatedBySemi.get(component.code)??[])].filter(b=>b.code!==i.code).sort((a,b)=>a.code.localeCompare(b.code));
  alternatives.set(i.code,candidates.map(b=>({code:b.code,factor:component.quantity/b.bom[0].quantity})));
 }
 const usedAsUncoated=new Map<string,number>();
 const takeUncoated=(code:string,q:number)=>{const sources:{code:string;quantity:number;allocated:number}[]=[];let remaining=positive(q);for(const b of alternatives.get(code)??[]){const physical=takeStock(b.code,remaining*b.factor),allocated=round(physical/b.factor);if(allocated<=0)continue;usedAsUncoated.set(b.code,(usedAsUncoated.get(b.code)??0)+physical);sources.push({code:b.code,quantity:physical,allocated});remaining=positive(remaining-allocated);}return {quantity:positive(q-remaining),sources};};
 const cover=(code:string,q:number)=>{const own=takeStock(code,q),incoming=takeIncoming(code,q-own),uncoated=takeUncoated(code,q-own-incoming.quantity);return {stock:own,incoming:incoming.quantity,incomingSources:incoming.sources,uncoated:uncoated.quantity,uncoatedSources:uncoated.sources};};
 // Root orders share ALL physical stock/job capacities in due-date order, even when
 // they request different coatings of the same uncoated SKU. Filtering never reassigns.
 const rootCover=new Map<string,ReturnType<typeof cover>>();
 for(const o of orders)if(!o.issue&&o.remaining>0&&items.get(o.code)?.stage==='finished')rootCover.set(o.id,cover(o.code,o.remaining));
 const demands=new Map<string,PlanningGrossDemand[]>(),gross=new Map<string,PlanningGrossDemand[]>();
 const add=(map:Map<string,PlanningGrossDemand[]>,code:string,d:PlanningGrossDemand)=>map.set(code,[...(map.get(code)??[]),d]);
 const errors:{code:string;message:string}[]=[],results:PlanningResultRow[]=[];
 for(const o of orders){if(o.issue){errors.push({code:o.code,message:o.number+': '+o.issue});continue;}if(o.remaining>0){const d={orderId:o.id,due:o.due,quantity:o.remaining,parent:o.number};add(demands,o.code,d);add(gross,o.code,d);}}
 const materialEdges=(code:string)=>accepted.filter(s=>s.code===code).flatMap(s=>s.materials??[]);
 const children=(code:string)=>[...new Set([...(items.get(code)?.bom??[]),...materialEdges(code),...(alternatives.get(code)??[])].map(b=>b.code))];
 const reachable=new Set<string>(),active=new Set<string>();
 function visit(code:string){if(active.has(code))throw new Error('Döngüsel reçete: '+code);if(reachable.has(code))return;active.add(code);if(items.has(code))for(const child of children(code))visit(child);active.delete(code);reachable.add(code);}
 for(const code of demands.keys())visit(code);for(const s of accepted)if(s.materials?.length)visit(s.code);for(const i of input.items)if((i.minimumStock??0)>0)visit(i.code);
 const owner=new Map<string,PlanningOrder>();for(const o of orders){if(o.issue)continue;const seen=new Set<string>();const assign=(code:string)=>{if(seen.has(code))return;seen.add(code);if(!owner.has(code))owner.set(code,o);for(const c of children(code))assign(c);};assign(o.code);}
 const parents=new Map([...reachable].map(c=>[c,0]));for(const code of reachable)for(const c of children(code))parents.set(c,(parents.get(c)??0)+1);
 const queue=[...reachable].filter(c=>parents.get(c)===0).sort();
 while(queue.length){
  const code=queue.shift()!,item=items.get(code),gs=gross.get(code)??[];
  const ds=(demands.get(code)??[]).sort((a,b)=>Number(!priority.has(a.orderId))-Number(!priority.has(b.orderId))||a.due.localeCompare(b.due)||(priority.get(a.orderId)??Number.MAX_SAFE_INTEGER)-(priority.get(b.orderId)??Number.MAX_SAFE_INTEGER)||a.parent.localeCompare(b.parent));
  if(!ds.length&&(input.quantities?.[code]??0)>0){const o=owner.get(code);if(o)ds.push({orderId:o.id,due:o.due,quantity:0,parent:item?.stage==='finished'?o.number:o.code});}
  if(item){
   // Gross quantities follow only the actual BOM, never pending job materials.
   for(const d of gs)for(const b of item.bom)if(b.quantity>0)add(gross,b.code,{...d,parent:code,quantity:round(d.quantity*b.quantity)});
   const supplies=accepted.filter(s=>s.code===code&&s.quantity>0),allocations:PlanningAllocation[]=[];
   const row:PlanningResultRow={...item,grossDemand:round(gs.reduce((n,d)=>n+d.quantity,0)),grossAllocations:gs,upperCovered:0,reservedStock:round(reservedStock.get(code)??0),reservedIncoming:round(reservedIncoming.get(code)??0),materialShortage:round(materialCommitments.filter(m=>m.code===code).reduce((n,m)=>n+m.shortage,0)),usedAsUncoated:round(usedAsUncoated.get(code)??0),orderDemand:0,orderNet:0,planNet:0,uncoatedUsed:0,uncoatedStocks:(alternatives.get(code)??[]).map(b=>({...b,stock:items.get(b.code)?.stock??0})),demand:0,stockUsed:0,incomingUsed:0,productionNeed:0,net:0,suggested:0,proposal:0,surplus:0,uncovered:0,allocations,supplies};
   for(const d of ds){const o=orders[priority.get(d.orderId)??-1];const root=o?.code===code&&d.parent===o.number?rootCover.get(d.orderId):undefined;const c=root??cover(code,d.quantity);const net=positive(d.quantity-c.stock-c.incoming-c.uncoated);allocations.push({...d,code,...c,planned:0,net,proposal:0});row.demand+=d.quantity;row.stockUsed+=c.stock;row.incomingUsed+=c.incoming;row.uncoatedUsed+=c.uncoated;row.net+=net;}
   row.orderDemand=round(allocations.filter(a=>priority.has(a.orderId)).reduce((n,a)=>n+a.quantity,0));row.orderNet=round(allocations.filter(a=>priority.has(a.orderId)).reduce((n,a)=>n+a.net,0));row.planNet=positive(row.net-row.orderNet);row.upperCovered=positive(row.grossDemand-row.orderDemand);row.productionNeed=row.grossDemand;
   row.stockReplenishment=positive((item.minimumStock??0)-(stock.get(code)??0)-(balances.get(code)??[]).reduce((n,s)=>n+s.remaining,0));
   const needed=round(row.net+row.stockReplenishment),manual=item.procurementType==='purchased'?undefined:input.quantities?.[code];
   if((needed>1e-7||manual!==undefined)&&!item.issues.length){
    row.suggested=needed<=1e-7?0:item.stage==='raw'||item.procurementType==='purchased'?needed:Math.ceil(Math.max(needed,item.minimum));row.proposal=manual??row.suggested;
    if(!Number.isFinite(row.proposal)||row.proposal<0||item.stage!=='raw'&&item.procurementType!=='purchased'&&!Number.isInteger(row.proposal))throw new Error('Geçersiz plan miktarı: '+code);
    row.surplus=positive(row.proposal-needed);row.uncovered=positive(needed-row.proposal);
    let remaining=row.proposal;for(const a of allocations){a.proposal=Math.min(remaining,a.net);remaining=positive(remaining-a.proposal);}
    // Minimum-stock/lot surplus is a common stock plan, not a new need of an
    // already covered first customer. Its children keep a separate plan source.
    if(remaining>1e-8)allocations.push({orderId:'plan:'+code,parent:code,due:allocations.find(a=>a.net>0)?.due??gs[0]?.due??'',quantity:0,code,stock:0,incoming:0,incomingSources:[],uncoated:0,uncoatedSources:[],planned:0,net:0,proposal:remaining});
    for(const a of allocations)if(a.proposal>0&&item.procurementType!=='purchased')for(const b of item.bom)if(b.quantity>0)add(demands,b.code,{orderId:a.orderId,due:a.due,parent:code,quantity:round(a.proposal*b.quantity)});
   }
   // Raw procurement for an existing job remains visible. Manufactured pending
   // inputs were reserved above and must NEVER trigger another semi/blank order.
   for(const supply of supplies){for(const m of supply.materials??[]){if((items.get(m.code)?.stage!=='raw'&&items.get(m.code)?.procurementType!=='purchased')||!(m.quantity>0))continue;let assigned=0;for(const a of allocations){const share=a.incomingSources.filter(s=>s.id===supply.id).reduce((n,s)=>n+s.allocated,0);if(share<=0)continue;assigned+=share;add(demands,m.code,{orderId:a.orderId,parent:code,due:a.due,quantity:round(m.quantity*share/supply.quantity)});}const remainder=positive(supply.quantity-assigned);if(remainder>1e-8)add(demands,m.code,{orderId:'job:'+supply.id,parent:code,due:supply.due,quantity:round(m.quantity*remainder/supply.quantity)});}}
   if(item.procurementType==='purchased'){row.purchaseNeed=needed;row.productionNeed=0;row.proposal=0;row.suggested=0;for(const a of allocations)a.proposal=0;}
   for(const k of ['demand','stockUsed','incomingUsed','uncoatedUsed','net','proposal','surplus'] as const)row[k]=round(row[k]);
   if(ds.length||gs.length||row.stockReplenishment>0||row.reservedStock>0||row.reservedIncoming>0||row.usedAsUncoated>0){results.push(row);for(const message of item.issues)errors.push({code,message});}
  }else if(ds.length||gs.length)errors.push({code,message:'Stok kartı bulunamadı.'});
  for(const c of children(code)){parents.set(c,parents.get(c)!-1);if(parents.get(c)===0)queue.push(c);}
 }
 return {calculationVersion:3,orders,rows:results,errors,materialCommitments};
}
