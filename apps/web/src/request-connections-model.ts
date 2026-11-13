export function openRequestConnections(rows:any[]=[]){
 return rows.filter(r=>r.job?[0,1].includes(Number(r.status)):!r.closed);
}
export function connectionState(row:any){return !row.job?'request':Number(row.status)===1?'active':'planned'}
