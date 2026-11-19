type Row=Record<string,any>;
const guid=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toLowerCase();
export function operationProgress(routes:Row[],receipts:Row[]){
 const matched=new Set<string>();
 const operations=routes.map(r=>{
  const slips=receipts.filter(s=>guid(s.routeId)===guid(r.id)&&s.job===r.job&&s.code===r.code);
  slips.forEach(s=>matched.add(s.id));
  const completed=slips.reduce((n,s)=>n+Number(s.completed),0);
  const defective=slips.reduce((n,s)=>n+Number(s.defective),0);
  return {...r,operationName:r.operationName,phase:r.phase,operation:r.operation,planned:Number(r.planned),completed,defective,remaining:Math.max(0,Number(r.planned)-completed),receiptCount:slips.length,
   status:Number(r.closed)?'Kapalı':completed>=Number(r.planned)&&Number(r.planned)>0?'Miktar tamamlandı':completed>0||Number(r.started)?'Devam ediyor':'Bekliyor',
   mismatch:Math.abs(Number(r.recordedCompleted)-completed)>0.000001,receipts:slips};
 });
 const measurable=operations.length>0&&operations.every(o=>Number.isFinite(o.planned)&&o.planned>0&&Number.isFinite(o.completed));
 const ratios=operations.map(o=>Math.max(0,Math.min(1,o.completed/o.planned)));const average=measurable?ratios.reduce((n,v)=>n+v,0)/ratios.length:null;
 const completedOperations=operations.filter(o=>o.planned>0&&o.completed>=o.planned).length;
 const active=operations.find(o=>o.status==='Devam ediyor')??operations.find(o=>o.status==='Bekliyor');
 const progress={percent:average===null?null:Math.floor(average*1000+1e-8)/10,completedOperations,totalOperations:operations.length,stage:active?String(active.phase)+' · '+String(active.operation??''):operations.length&&completedOperations===operations.length?'Operasyonlar tamamlandı':'Fiş kontrolü gerekli'};
 return {operations,progress,unmatched:receipts.filter(s=>!matched.has(s.id))};
}
