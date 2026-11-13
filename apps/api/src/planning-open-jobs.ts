export function openWorkOrderCounts(rows:{upl_isemri:string;upl_kodu:string;upl_uretim_tuket:unknown;status:unknown;planned:unknown}[]){
 const jobs=new Map<string,Map<string,number>>();for(const r of rows){const status=Number(r.status);if(Number(r.upl_uretim_tuket)!==1||!Number.isFinite(Number(r.planned))||Number(r.planned)<=0||![0,1].includes(status))continue;let list=jobs.get(r.upl_kodu);if(!list){list=new Map();jobs.set(r.upl_kodu,list)}list.set(r.upl_isemri,status)}
 return Object.fromEntries([...jobs].map(([code,jobs])=>[code,{total:jobs.size,active:[...jobs.values()].filter(s=>s===1).length,planned:[...jobs.values()].filter(s=>s===0).length}]));
}
