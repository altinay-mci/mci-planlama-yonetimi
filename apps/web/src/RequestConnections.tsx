import {useState} from 'react';
import {Search,FileText,Clock3,CircleCheck,ArrowRight,Inbox,Layers3} from 'lucide-react';
import WorkOrderPdfButton from './WorkOrderPdfButton';
import {openRequestConnections,connectionState} from './request-connections-model';
import './request-connections.css';
const fmt=(v:unknown)=>Number(v??0).toLocaleString('tr-TR',{maximumFractionDigits:3});
const labels={request:'Üretim talebi',planned:'Planlanan',active:'Aktif'};
const icons={request:FileText,planned:Clock3,active:CircleCheck};
export default function RequestConnections({rows,api,disabled,materialsReady,onResume}:{rows:any[];api:(p:string)=>Promise<any>;disabled:boolean;materialsReady:boolean;onResume:(r:any)=>void}){
 const [q,setQ]=useState(''),[filter,setFilter]=useState('all');
 const open=openRequestConnections(rows),shown=open.filter(r=>(filter==='all'||connectionState(r)===filter)&&`${r.series} ${r.number} ${r.job??''}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')));
 return <section className="request-connections"><header><div><span className="rc-heading-icon"><Layers3 size={20}/></span><div><h3>Açık talepler ve iş emirleri <span>{open.length}</span></h3><p>Bu ürünün devam eden üretim kayıtları</p></div></div><label className="rc-search"><Search size={16}/><input aria-label="Talep veya iş emri ara" placeholder="Talep / iş emri ara…" value={q} onChange={e=>setQ(e.target.value)}/></label></header>
 <nav aria-label="Üretim kaydı durumu">{(['all','active','planned','request'] as const).map(state=><button type="button" key={state} aria-pressed={filter===state} onClick={()=>setFilter(state)}>{state==='all'?'Tümü':labels[state]}<b>{state==='all'?open.length:open.filter(r=>connectionState(r)===state).length}</b></button>)}</nav>
 <div className="rc-table-scroll"><table><thead><tr><th>Talep fişi</th><th>İş emri</th><th>Durum</th><th className="rc-numeric">Talep · adet</th><th className="rc-numeric">Planlanan · adet</th><th>İşlemler</th></tr></thead><tbody>{shown.map((r,i)=>{const state=connectionState(r),Icon=icons[state];return <tr key={r.id+':'+r.job+':'+i}><td><span className="rc-document"><FileText size={15}/><b>{r.series} {r.number}</b></span></td><td>{r.job?<strong className="rc-job-code">{r.job}</strong>:<span className="rc-muted">Henüz oluşturulmadı</span>}</td><td><span className={'rc-badge '+state}><Icon size={13}/>{labels[state]}</span></td><td className="rc-numeric">{fmt(r.quantity)}</td><td className="rc-numeric"><b>{fmt(r.planned)}</b></td><td><div className="rc-row-actions">{r.job&&<WorkOrderPdfButton job={r.job} api={api} chooseFormat/>}{!r.closed&&(!r.job||Number(r.status)===0)&&<button type="button" className="rc-resume" disabled={disabled||(!r.job&&!materialsReady)} onClick={()=>onResume(r)}>Aktifleştir <ArrowRight size={14}/></button>}</div></td></tr>})}</tbody></table></div>
 {!shown.length&&<div className="rc-empty"><Inbox size={28}/><b>{open.length?'Filtreye uygun kayıt yok':'Açık talep veya iş emri yok'}</b><span>{open.length?'Arama veya durum filtresini değiştirin.':'Yeni üretim kayıtları burada görünecek.'}</span></div>}
 </section>;
}
