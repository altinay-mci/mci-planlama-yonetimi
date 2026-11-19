export function actionSources(row:any,orders:Map<string,any>,supplies:any[]){
 const groups=new Map<string,any>();
 for(const a of row.allocations??[]){
  if(!(a.quantity>0)||(!(a.net>0)&&!(a.proposal>0)))continue;
  const order=orders.get(a.orderId),job=String(a.orderId).startsWith('job:')?String(a.orderId).slice(4):'';
  const plan=String(a.orderId).startsWith('plan:')?String(a.orderId).slice(5):'';
  const output=job?supplies.find(s=>s.id===job):null;
  const kind=order?'order':job?'job':plan?'plan':'unknown',key=kind+':'+a.orderId;
  const source=groups.get(key)??{kind,id:order?.id??(job||String(a.orderId)),number:order?.number??(plan?'Ortak stok / parti planı · '+plan:job),customer:order?.customer??'',code:order?.code??output?.code??plan,due:order?.due??output?.due??a.due??'',quantity:0,net:0};
  source.quantity+=a.quantity;source.net+=a.net??0;groups.set(key,source);
 }
 if(row.stockReplenishment>0)groups.set('minimum-stock',{kind:'minimum-stock',id:'minimum-stock',number:'Minimum stok tamamlama',quantity:row.stockReplenishment,net:row.stockReplenishment,due:''});
 return [...groups.values()].sort((a,b)=>a.due.localeCompare(b.due)||a.number.localeCompare(b.number));
}
