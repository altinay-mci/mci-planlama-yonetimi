import {sqlText} from './mikro-transfer.model.js';
export type MaterialFilter={kind:'all'|'finished'|'semi'|'blank'|'raw';code:string;name:string;page:number};
const stage="CASE WHEN sto_cins=4 THEN 'finished' WHEN sto_cins=11 THEN 'raw' WHEN sto_kod LIKE N'%-BL-%' OR sto_kod LIKE N'%-BL' OR sto_isim LIKE N'%Blank%' THEN 'blank' ELSE 'semi' END";
const like=(v:string)=>sqlText('%'+v.replace(/[!%_\[\]]/g,'!$&')+'%');
export function materialSearchSql(filter:MaterialFilter){
 const where=['sto_iptal=0','sto_cins IN(3,4,11)'];
 if(filter.code.trim())where.push(`sto_kod LIKE ${like(filter.code.trim())} ESCAPE '!'`);
 if(filter.name.trim())where.push(`sto_isim LIKE ${like(filter.name.trim())} ESCAPE '!'`);
 const base=`SELECT sto_kod code,sto_isim name,sto_birim1_ad unit,${stage} kind FROM dbo.STOKLAR WHERE ${where.join(' AND ')}`;
 const selected=filter.kind==='all'?'1=1':`m.kind=${sqlText(filter.kind)}`;
 return {counts:`SELECT m.kind,COUNT(*) count FROM (${base}) m GROUP BY m.kind`,rows:(page:number)=>`SELECT m.* FROM (${base}) m WHERE ${selected} ORDER BY m.kind,m.code OFFSET ${(page-1)*50} ROWS FETCH NEXT 50 ROWS ONLY`};
}
