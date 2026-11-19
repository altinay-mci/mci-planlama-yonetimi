export type CoverageKind='finished'|'semi'|'fason'|'production'|'missing';
export type CoverageSegment={id:CoverageKind;label:string;quantity:number;percent:number};
const positive=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,v):0;
/** Display only: disjoint portions of the remaining order, never a new reservation or need calculation. */
export function salesCoverage(entry:{order:{remaining:number};ready:number;semiAvailable:number;fason:number;producing:number}):CoverageSegment[]{
 const remaining=positive(entry.order.remaining);let rest=remaining;
 const take=(v:number)=>{const n=Math.min(rest,positive(v));rest=Math.max(0,rest-n);return n;};
 // Finished and already ordered coating cover lower-stage requirements first.
 const finished=take(entry.ready),fason=take(entry.fason),semi=take(entry.semiAvailable),production=take(entry.producing);
 return ([['finished','Mamul',finished],['semi','Yarı mamul / Kaplamasız',semi],['fason','Fason',fason],['production','Üretim',production],['missing','Eksik',rest]] as [CoverageKind,string,number][]).map(([id,label,quantity])=>({id,label,quantity,percent:remaining>0?quantity/remaining*100:0}));
}
