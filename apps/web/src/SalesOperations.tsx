import {useCallback,useEffect,useMemo,useState} from 'react';
import {PackageCheck,Factory,Truck,RefreshCw,Search,Clock,Boxes} from 'lucide-react';
import {useViewState} from './view-state';
import {normalizePlanningSnapshot,planningNumber as fmt} from './planning-snapshot';
import {salesOrderRows} from './sales-order-model';
import ProductionProgress from './ProductionProgress';
import './sales-operations.css';
import {salesStates} from './SalesStatus';
import SalesOrderTable from './SalesOrderTable';
type Api=(path:string,options?:RequestInit)=>Promise<any>;
const states=salesStates;
export default function SalesOperations({api}:{api:Api}){
 const [data,setData]=useState<any>(null),[jobs,setJobs]=useState<any>(null),[error,setError]=useState(''),[progressError,setProgressError]=useState(''),[busy,setBusy]=useState(false),[progressBusy,setProgressBusy]=useState(false),[q,setQ]=useViewState('sales-search',''),[state,setState]=useViewState('sales-state','all',v=>typeof v==='string'&&v in states),[from,setFrom]=useViewState('sales-from',''),[to,setTo]=useViewState('sales-to',''),[resetKey,setResetKey]=useState(0),[selectedId,setSelectedId]=useViewState('sales-focus-selection',''),[job,setJob]=useState<{code:string;id:string}|null>(null);
 const loadProgress=useCallback(async(refresh=false)=>{setProgressBusy(true);setProgressError('');try{for(let attempt=0;;attempt++){try{setJobs(await api('/planning/sales-progress'+(refresh?'?refresh=1':'')));break}catch(e){if(attempt>=8||!(e instanceof Error)||!e.message.includes('Başka bir Mikro bağlantı/aktarım işlemi'))throw e;await new Promise(resolve=>setTimeout(resolve,750))}}}catch(e){setProgressError((e as Error).message)}finally{setProgressBusy(false)}},[api]);
 const load=useCallback(async()=>{setBusy(true);setError('');try{setData(normalizePlanningSnapshot(await api('/planning')))}catch(e){setError((e as Error).message)}finally{setBusy(false)}},[api]);
 useEffect(()=>{void load();void loadProgress()},[load,loadProgress]);
 async function refresh(){setBusy(true);setError('');try{setData(normalizePlanningSnapshot(await api('/planning/refresh',{method:'POST'})));await loadProgress(true)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const entries=useMemo(()=>data?.loaded?salesOrderRows(data):[],[data]);
 const progress=useMemo(()=>new Map<string,any>((jobs?.jobs??[]).map((j:any)=>[j.job+'\0'+j.code,j])),[jobs]);
 const filtered=useMemo(()=>{const query=q.toLocaleLowerCase('tr-TR').trim();return entries.filter(e=>(state==='all'||e.state===state)&&(!from||e.order.due>=from)&&(!to||e.order.due<=to)&&(!query||[e.order.number,e.order.code,e.order.customer,e.product?.name,e.product?.shortCode,...e.semi.map(s=>s.item.code)].join(' ').toLocaleLowerCase('tr-TR').includes(query)))},[entries,q,state,from,to]);
 const change=(fn:()=>void)=>fn();
 const resetAll=()=>{setQ('');setState('all');setFrom('');setTo('');setResetKey(v=>v+1)};
 const selected=filtered.find(e=>e.order.id===selectedId)??filtered[0]??null;
 function openJob(id:string,code:string){setJob({id,code})}
 return <section className="sales-operations coverage-screen"><header className="sales-heading"><div><div className="eyebrow">Satış operasyon · SBACNC_TEST</div><h1>Sipariş durumu</h1><p>Kalan siparişin karşılığı: mamul, yarı mamul, fason ve üretim.</p></div><button className="button primary" disabled={busy||progressBusy} onClick={refresh}><RefreshCw size={17}/>{busy?'Yenileniyor…':'Mikro’dan yenile'}</button></header>
 <div className="coverage-screen-summary"><strong>{fmt(entries.length)} açık sipariş</strong><span>Kalan <b>{fmt(entries.reduce((n,e)=>n+Number(e.order.remaining),0))}</b> adet</span><span>Mamul stoktan karşılanan <b>{entries.filter(e=>e.state==='ready').length}</b> sipariş</span></div>
 <div className="sales-filters"><label className="search"><Search size={18}/><input aria-label="Satış siparişlerinde ara" value={q} onChange={e=>change(()=>setQ(e.target.value))} placeholder="Müşteri, sipariş, üretim / sipariş kodu…"/></label><label>Durum<select value={state} onChange={e=>change(()=>setState(e.target.value))}>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label>Termin başlangıcı<input type="date" value={from} onChange={e=>change(()=>setFrom(e.target.value))}/></label><label>Termin sonu<input type="date" value={to} onChange={e=>change(()=>setTo(e.target.value))}/></label><button className="button ghost" onClick={resetAll}>Temizle</button></div>
 {error&&<p className="info-box amber" role="alert">{error}</p>}{progressError&&<p className="info-box amber" role="alert">Operasyon ilerlemesi alınamadı: {progressError} <button className="button secondary" disabled={progressBusy} onClick={()=>loadProgress()}>İlerlemeyi yeniden oku</button></p>}
 <div className="sales-data-note"><span>{data?.readAt?'Sipariş/stok: '+new Date(data.readAt).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'Veri bekleniyor'}</span><span>{jobs?.readAt?'Operasyonlar: '+new Date(jobs.readAt).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):''}</span><details><summary>Stok ve ilerleme nasıl okunur?</summary><p>Stok kaynağı: {data?.stockSource??'Mikro'}. Stok payları tüm siparişlerin termin sırasına göre hesaplanır; gerçek rezervasyon veya sevk onayı değildir. BiWMS toplama/bloke kontrolü henüz bağlı değildir. Yarı mamul ve kaplamasız mamul, dönüşüm işlemi yapılmadan sevke hazır sayılmaz. Fason iş emri ile gerçek fasona çıkış fişi ayrı gösterilir. Yüzde, iş emrindeki operasyonların tamamlanan/planlanan oranlarının eşit ağırlıklı ortalamasıdır; teslim tarihi tahmini değildir.</p></details></div>
 {busy&&!data?<p>Yükleniyor…</p>:data&&!data.loaded?<p className="info-box">Henüz sipariş verisi yok. Mikro’dan yenile ile okuyun.</p>:<SalesOrderTable api={api} rows={filtered} resetKey={resetKey} onReset={resetAll} totalCount={entries.length} selected={selected} onSelect={setSelectedId} onJob={openJob} progress={progress} progressBusy={progressBusy} progressError={progressError}/>}

 {job&&<ProductionProgress code={job.code} initialJob={job.id} onlyJob api={api} onClose={()=>setJob(null)}/>}
 </section>
}
