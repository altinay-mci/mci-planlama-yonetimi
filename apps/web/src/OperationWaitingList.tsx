import {useEffect,useRef,useState} from 'react';
import {RefreshCw,ListFilter,CheckCircle2,Clock3} from 'lucide-react';
import {useViewState} from './view-state';
import {useOffline} from './OfflineContext';
import WorkOrderForm from './WorkOrderForm';
import {filterWaitingRows,locationOptions,locationName,type WaitingOperation} from './operation-waiting-model';
import './operation-waiting.css';
type Api=(path:string,options?:RequestInit)=>Promise<any>;
type Data={readAt:string;today:string;operations:{code:string;name:string}[];rows:WaitingOperation[]};
const fmt=(n:number)=>n==null||!Number.isFinite(n)?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:3});
const day=(s:string|null)=>s?s.split('-').reverse().join('.'):'—';
const time=(seconds:number|null)=>seconds===null?'—':fmt(Math.ceil(seconds/60))+' dk';
export default function OperationWaitingList({api}:{api:Api}){
 const offline=useOffline();
 const [operation,setOperation]=useViewState('operation-waiting.operation',''),[location,setLocation]=useViewState('operation-waiting.location',''),[status,setStatus]=useViewState('operation-waiting.status','all',v=>['all','0','1'].includes(String(v))),[q,setQ]=useViewState('operation-waiting.q',''),[from,setFrom]=useViewState('operation-waiting.from',''),[to,setTo]=useViewState('operation-waiting.to',''),[late,setLate]=useViewState('operation-waiting.late',false,v=>typeof v==='boolean');
 const [data,setData]=useState<Data|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0),[job,setJob]=useState('');
 const refresh=useRef(false);
 useEffect(()=>{if(offline.enabled){setData(null);return}const abort=new AbortController();let live=true;
  setBusy(true);setError('');setData(null);
  const read=async()=>{for(let attempt=0;;attempt++){try{return await api('/planning/operation-waiting?refresh='+(refresh.current?'1':'0'),{signal:abort.signal})}catch(e){if(abort.signal.aborted||attempt>=5||!(e instanceof Error)||!e.message.includes('Başka bir Mikro bağlantı/aktarım işlemi'))throw e;await new Promise(resolve=>setTimeout(resolve,500))}}};
  read().then(value=>{if(live)setData(value)}).catch(e=>{if(live&&e.name!=='AbortError')setError(e.message)}).finally(()=>{if(live){setBusy(false);refresh.current=false}});
  return()=>{live=false;abort.abort()};
 },[api,revision,offline.enabled]);
 const invalidDates=!!from&&!!to&&from>to;
 const rows=invalidDates?[]:filterWaitingRows(data?.rows??[],{operation,location,status,q,from,to,late});
 const ready=rows.filter(r=>r.readiness==='ready'),waiting=rows.filter(r=>r.readiness==='waiting');
 const locations=[...new Map((data?.rows??[]).flatMap(locationOptions)).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));
 const reset=()=>{setOperation('');setLocation('');setStatus('all');setQ('');setFrom('');setTo('');setLate(false)};
 return <section className="operation-waiting" aria-busy={busy}>
  <header className="ow-heading"><div><span>Üretim Planlama</span><h1>Operasyon bekleme listesi</h1><p>Açık iş emirleri · Operasyon sırasına göre hazır ve bekleyen adetler</p></div><button className="button primary" disabled={busy||offline.enabled} onClick={()=>{refresh.current=true;setRevision(n=>n+1)}}><RefreshCw size={16} className={busy?'spin':''}/>{busy?'Okunuyor…':'Mikro’dan yenile'}</button></header>
  <div className="ow-filters"><label>Operasyon<select aria-label="Operasyon" value={operation} onChange={e=>setOperation(e.target.value)}><option value="">Tüm operasyonlar</option>{operation&&!data?.operations.some(o=>o.code===operation)&&<option value={operation}>{operation}</option>}{data?.operations.map(o=><option key={o.code} value={o.code}>{o.code} · {o.name}</option>)}</select></label>
   <label>İş merkezi / grubu<select aria-label="İş merkezi / grubu" value={location} onChange={e=>setLocation(e.target.value)}><option value="">Tümü</option>{location&&!locations.some(([key])=>key===location)&&<option value={location}>{location}</option>}{locations.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
   <label>İş emri durumu<select aria-label="İş emri durumu" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Aktif ve planlanan</option><option value="1">Aktif</option><option value="0">Planlanan</option></select></label>
   <label className="ow-search">İş emri / ürün / operasyon<input aria-label="İş emri / ürün / operasyon" type="search" placeholder="Kod veya ad ile ara…" value={q} maxLength={100} onChange={e=>setQ(e.target.value)}/></label>
   <label>Termin başlangıcı<input aria-label="Termin başlangıcı" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Termin sonu<input aria-label="Termin sonu" type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><label className="ow-check"><input type="checkbox" checked={late} onChange={e=>setLate(e.target.checked)}/>Yalnız gecikenler</label><button className="button ghost" onClick={reset}><ListFilter size={15}/>Filtreleri temizle</button>
  </div>
  {invalidDates&&<p role="alert" className="ow-error">Termin başlangıcı, termin sonundan sonra olamaz.</p>}
  {offline.enabled&&<p className="ow-error">Hazır adetleri hesaplamak için Mikro bağlantısı gerekir. Çevrimdışı veriyle hazır iş listesi oluşturulmaz.</p>}
  {error&&<p role="alert" className="ow-error">{error} <button className="button secondary" onClick={()=>{refresh.current=true;setRevision(n=>n+1)}}>Tekrar dene</button></p>}
  {busy&&<p role="status" className="ow-empty">İş emirleri, rotalar ve tamamlama fişleri okunuyor…</p>}
  {data&&<><div className="ow-summary"><span><b>{rows.length}</b> operasyon satırı · <b>{new Set(rows.map(r=>r.job)).size}</b> iş emri</span><span>Son okuma: {new Date(data.readAt).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</span></div>
   <WaitingSection title="İşleme hazır" ready rows={ready} onOpen={setJob}/><WaitingSection title="Önceki operasyonu bekleyenler" rows={waiting} onOpen={setJob}/>
   <details className="ow-help"><summary>Hazır adet ve süre nasıl hesaplanır?</summary><p>Hazır adet, önceki aşamalardan gelen sağlam adetten bu operasyondaki tamamlanan ve bozuk adet çıkarılarak bulunur. Kısmi adet hazırsa iş emri hazır listesinde görünür; önceki aşamayı bekleyen miktar ayrı yazılır. Aynı aşamadaki operasyonlar paralel değerlendirilir. İlk operasyonun önceki aşama koşulu yoktur; malzeme, makine uygunluğu ve planlanan iş emrinin aktifleştirilmesi ayrıca kontrol edilir.</p><p>Kalan süre, iş emrinde kayıtlı toplam işlem süresinin kalan adede oranlanmasıyla hesaplanır; başlanmamış operasyonda hazırlık süresi eklenir. Eksik süre “—” olarak görünür. Kapalı ve miktarı tamamlanmış operasyonlar listelenmez. Eşleşmeyen fiş veya geçersiz miktar varsa iş hazır gösterilmez.</p></details>
  </>}
  {job&&<WorkOrderForm key={job} job={job} api={api} onClose={()=>setJob('')}/>}
 </section>;
}
function WaitingSection({title,ready=false,rows,onOpen}:{title:string;ready?:boolean;rows:WaitingOperation[];onOpen:(job:string)=>void}){
 return <section className={'ow-section '+(ready?'is-ready':'is-waiting')} aria-label={title}><header>{ready?<CheckCircle2 size={18}/>:<Clock3 size={18}/>}<h2>{title}</h2><span>{rows.length} operasyon satırı</span></header><div className="ow-scroll"><table><thead><tr><th>İş emri / Ürün</th><th>Operasyon</th><th>İş merkezi / grubu</th><th>Plan / Tamamlanan</th><th>Kalan</th><th>Hazır</th><th>Bekleyen</th><th>Önceki aşama / Durum</th><th>Kalan süre</th><th>Termin</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><button className="ow-job" onClick={()=>onOpen(r.job)}>{r.job}</button><span className="ow-job-state">{r.jobStatus===0?'Planlanan':'Aktif'}</span><small><b>{r.code}</b></small><small className="ow-product">{r.productName}</small></td><td><b>{r.phase} · {r.operation}</b><small>{r.operationName}</small></td><td>{locationName(r)}{r.center&&r.workCenterGroup&&<small>{r.workCenterGroupName||r.workCenterGroup}</small>}</td><td className="ow-num">{fmt(r.planned)} / {fmt(r.completed)}<small>{r.unit||'Birim tanımsız'}{r.defective>0?' · Bozuk: '+fmt(r.defective):''}</small></td><td className="ow-num"><b>{fmt(r.remaining)}</b></td><td className="ow-num"><strong className={r.readyQuantity>0?'ow-ready-qty':''}>{fmt(r.readyQuantity)}</strong></td><td className="ow-num">{fmt(r.blockedQuantity)}</td><td className={r.dataIssue?'ow-warning':''}><b>{r.previousOperation||'İlk operasyon'}</b><small>{r.reason}</small>{r.previousCompleted!==null&&<small>Önceki aşamalardan gelen: {fmt(r.previousCompleted)}</small>}</td><td className="ow-num">{time(r.remainingSeconds)}</td><td className="ow-due">{day(r.due)}{r.lateDays>0&&<strong>{r.lateDays} gün gecikmiş</strong>}</td></tr>)}</tbody></table>{!rows.length&&<p className="ow-empty">Bu bölümde filtrelere uygun operasyon bulunamadı.</p>}</div></section>;
}
