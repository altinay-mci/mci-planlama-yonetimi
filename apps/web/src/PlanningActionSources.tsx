const fmt=(n:number)=>n.toLocaleString('tr-TR',{maximumFractionDigits:3});
export default function PlanningActionSources({entry,onJob}:{entry:any;onJob:(job:string,code:string)=>void}){
 return <section className="action-demand-sources"><h3>İhtiyaç kaynakları</h3>{!entry.sources?<p>Kaynak ayrıntıları için verileri yenileyin.</p>:entry.sources.length?entry.sources.map((s:any)=><div className="action-demand-source" key={s.kind+':'+s.id}>
  <div><span className="action-source-type">{s.kind==='order'?'Sipariş':s.kind==='job'?'Açık iş emri':s.kind==='minimum-stock'?'Stok hedefi':s.kind==='plan'?'Ortak üretim planı':'Kaynağı kontrol edin'}</span>{s.kind==='job'&&s.code?<button type="button" className="action-source-job" onClick={()=>onJob(s.number,s.code)} aria-label={s.number+' iş emri operasyonları ve fişleri'}>{s.number} ↗</button>:<b>{s.number||s.id}</b>}</div>
  {s.customer&&<small>{s.customer}</small>}{s.code&&<small>{s.kind==='job'?'İş emrinde üretilen':s.kind==='plan'?'Planlanan ürün':'Sipariş ürünü'}: {s.code}</small>}
  <small>Bu ürüne ihtiyaç: <b>{fmt(s.quantity)} adet</b> · Stok/giriş sonrası net: <b>{fmt(s.net)} adet</b>{s.due&&<> · Termin: {s.due}</>}</small>
 </div>):<p>Sipariş veya iş emri kaynağı bulunamadı; üretim hesabını kontrol edin.</p>}{entry.lotSurplus>0&&<p>Minimum iş emri / parti nedeniyle ek üretim: <b>{fmt(entry.lotSurplus)} adet</b></p>}</section>;
}
