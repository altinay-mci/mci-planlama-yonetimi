export type ProductionStock={sto_kod:string;sto_isim:string;sto_cins:unknown};
export function stockStage(s:ProductionStock):'finished'|'semi'|'blank'|'raw'{const kind=Number(s.sto_cins);return kind===4?'finished':kind===3?(/-BL(?:-|$)/i.test(s.sto_kod)||/blank/i.test(s.sto_isim)?'blank':'semi'):'raw'}
export function semiToFinishedJobs(stocks:ProductionStock[],work:{upl_isemri:string;upl_kodu:string;upl_uretim_tuket:unknown;planned:unknown}[]){
 const stages=new Map(stocks.map(s=>[s.sto_kod,stockStage(s)]));
 const consumers=new Set(work.filter(w=>Number(w.upl_uretim_tuket)===0&&Number(w.planned)>0&&stages.get(w.upl_kodu)==='semi').map(w=>w.upl_isemri));
 return new Set(work.filter(w=>Number(w.upl_uretim_tuket)===1&&Number(w.planned)>0&&stages.get(w.upl_kodu)==='finished'&&consumers.has(w.upl_isemri)).map(w=>w.upl_isemri));
}
// Finished stock may be sent for coating; its actual departure voucher proves the external shipment.
export function outsourcingCandidateJobs(stocks:ProductionStock[],work:{upl_isemri:string;upl_kodu:string;upl_uretim_tuket:unknown;planned:unknown}[]){const stages=new Map(stocks.map(s=>[s.sto_kod,stockStage(s)]));const inputs=new Set(work.filter(w=>Number(w.upl_uretim_tuket)===0&&Number(w.planned)>0&&['semi','finished'].includes(stages.get(w.upl_kodu)??'')).map(w=>w.upl_isemri));return new Set(work.filter(w=>Number(w.upl_uretim_tuket)===1&&Number(w.planned)>0&&stages.get(w.upl_kodu)==='finished'&&inputs.has(w.upl_isemri)).map(w=>w.upl_isemri))}
