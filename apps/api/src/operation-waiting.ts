import {operationProgress} from './planning-progress.js';
type Row=Record<string,any>;
const EPS=0.000001;
const text=(v:unknown)=>String(v??'').trim();
export function operationWaitingRows(routes:Row[],receipts:Row[],today:string){
 const groups=new Map<string,Row[]>(),slips=new Map<string,Row[]>();
 const key=(r:Row)=>r.job+'\0'+r.code;
 for(const r of routes){const k=key(r);if(!groups.has(k))groups.set(k,[]);groups.get(k)!.push(r)}
 for(const r of receipts){const k=key(r);if(!slips.has(k))slips.set(k,[]);slips.get(k)!.push(r)}
 const result:Row[]=[];
 for(const [k,rows] of groups){
  rows.sort((a,b)=>Number(a.phase)-Number(b.phase)||Number(a.line)-Number(b.line)||text(a.id).localeCompare(text(b.id)));
  const detail=operationProgress(rows,slips.get(k)??[]);
  const invalid=detail.unmatched.length>0||detail.operations.some(o=>![o.planned,o.completed,o.defective,Number(o.phase)].every(Number.isFinite)||o.planned<=0||o.completed<0||o.defective<0);
  for(const o of detail.operations as (typeof detail.operations[number]&Row)[]){
   if(Number(o.closed)||o.remaining<=EPS)continue;
   const previous=detail.operations.filter(p=>Number(p.phase)<Number(o.phase));
   // Same-phase routes are parallel. Every earlier phase must have supplied good output.
   const available=previous.length?Math.min(...previous.map(p=>p.completed))-o.completed-o.defective:o.remaining;
   const readyQuantity=invalid?0:Math.max(0,Math.min(o.remaining,available));
   const blockedQuantity=Math.max(0,o.remaining-readyQuantity);
   const previousOperation=previous.filter(p=>p.completed===Math.min(...previous.map(p=>p.completed))).map(p=>text(p.operationName)||text(p.operation)).join(' / ');
   const duration=Number(o.duration),setup=Number(o.setup);
   const timingValid=o.duration!=null&&o.setup!=null&&[duration,setup].every(v=>Number.isFinite(v)&&v>=0);
   const remainingSeconds=timingValid?duration/o.planned*o.remaining+(o.receiptCount||Number(o.started)?0:setup):null;
   const due=text(o.due).slice(0,10),validDue=/^\d{4}-\d{2}-\d{2}$/.test(due)&&due>='2000-01-01';
   const lateDays=validDue?Math.max(0,Math.round((Date.parse(today+'T00:00:00Z')-Date.parse(due+'T00:00:00Z'))/86400000)):0;
   result.push({...o,receipts:undefined,id:text(o.id),job:text(o.job),code:text(o.code),phase:Number(o.phase),jobStatus:Number(o.jobStatus),readyQuantity,blockedQuantity,
    readiness:readyQuantity>EPS?'ready':'waiting',previousOperation,previousCompleted:previous.length?Math.max(0,Math.min(...previous.map(p=>p.completed))):null,
    reason:invalid?'Tamamlama fişleri veya rota miktarları kontrol edilmeli.':readyQuantity>EPS?(previous.length?(blockedQuantity>EPS?'Kısmi adet hazır; kalan miktar önceki aşamaları bekliyor.':'Önceki aşamalardan yeterli adet geldi.'):'İlk operasyon; önceki aşama yok.'):previousOperation+' aşamasından kullanılabilir adet bekleniyor.',
    remainingSeconds,due:validDue?due:null,lateDays,dataIssue:invalid});
  }
 }
 return result.sort((a,b)=>(a.due??'9999').localeCompare(b.due??'9999')||a.job.localeCompare(b.job)||a.code.localeCompare(b.code)||a.phase-b.phase||Number(a.line)-Number(b.line));
}
