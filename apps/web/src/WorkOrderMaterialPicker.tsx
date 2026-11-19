import {useEffect,useState} from 'react';
import './work-order-material-picker.css';
type Material={code:string;name:string;unit:string;kind:string};
type Api=(path:string,options?:RequestInit)=>Promise<any>;
const types=[['all','Tümü'],['finished','Mamul'],['semi','Yarı mamul'],['blank','Blank'],['raw','Ham madde']] as const;
const label=(kind:string)=>types.find(t=>t[0]===kind)?.[1]??kind;
function initialKind(row:any){return Number(row.stockKind)===4?'finished':Number(row.stockKind)===11?'raw':/-BL(?:-|$)/i.test(row.code)||/blank/i.test(row.name)?'blank':Number(row.stockKind)===3?'semi':'all'}
export function WorkOrderMaterialPicker({api,row,value,onChange}:{api:Api;row:any;value:string;onChange:(code:string)=>void}){
 const [kind,setKind]=useState(initialKind(row)),[code,setCode]=useState(''),[name,setName]=useState(''),[page,setPage]=useState(1),[revision,setRevision]=useState(0);
 const [rows,setRows]=useState<Material[]>([]),[counts,setCounts]=useState<Record<string,number>>({}),[total,setTotal]=useState(0),[loadedPage,setLoadedPage]=useState(0),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [selected,setSelected]=useState<Material>({code:row.code,name:row.name??'',unit:row.unit,kind:initialKind(row)});
 useEffect(()=>{let live=true;const abort=new AbortController();setLoading(true);setError('');if(page===1){setRows([]);setLoadedPage(0)}
  const timer=setTimeout(async()=>{try{
   let data:any;
   for(let attempt=0;;attempt++){try{data=await api('/planning/work-orders/materials?'+new URLSearchParams({kind,code,name,page:String(page)}),{signal:abort.signal});break}catch(e){if(!live)throw e;if(attempt>=5||!(e instanceof Error)||!e.message.includes('Başka bir Mikro bağlantı/aktarım işlemi'))throw e;await new Promise(resolve=>setTimeout(resolve,300));if(!live)return}}
   if(live){setRows(previous=>page===1?data.rows:[...new Map([...previous,...data.rows].map((m:Material)=>[m.code,m])).values()]);setCounts(data.counts);setTotal(data.total);setLoadedPage(data.page)}
  }catch(e){if(live&&(e as Error).name!=='AbortError')setError((e as Error).message)}finally{if(live)setLoading(false)}},300);
  return()=>{live=false;clearTimeout(timer);abort.abort()};
 },[api,kind,code,name,page,revision]);
 const choose=(m:Material)=>{setSelected(m);onChange(m.code)};
 return <section className="material-picker" aria-label="Tüketilecek ürün seçimi"><div className="material-picker-filters"><label>Ürün türü<select value={kind} onChange={e=>{setKind(e.target.value);setPage(1)}}>{types.map(([id,text])=><option key={id} value={id}>{text}{id==='all'?'':counts[id]!==undefined?' · '+counts[id].toLocaleString('tr-TR'):''}</option>)}</select></label><label>Stok kodu<input value={code} maxLength={100} onChange={e=>{setCode(e.target.value);setPage(1)}} placeholder="Kodun tamamı veya bir kısmı"/></label><label>Ürün adı<input value={name} maxLength={100} onChange={e=>{setName(e.target.value);setPage(1)}} placeholder="Ürün adında ara"/></label></div>
 <div className="material-picker-selected"><span>Seçili ürün</span><b>{value}</b><span>{selected.name}</span><small>{label(selected.kind)} · {selected.unit}</small></div>
 {error&&<p role="alert" className="monitor-error">{error} <button type="button" className="button ghost" onClick={()=>setRevision(n=>n+1)}>Tekrar dene</button></p>}
 <div className="material-picker-results" aria-busy={loading}><table><thead><tr><th>Stok kodu</th><th>Ürün adı</th><th>Tür / Birim</th></tr></thead><tbody>{rows.map(m=><tr key={m.code} className={m.code===value?'selected':''} aria-selected={m.code===value} tabIndex={loading?-1:0} onClick={()=>{if(!loading)choose(m)}} onKeyDown={e=>{if(!loading&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(m)}}}><td><label><input type="radio" name="consumption-material" checked={m.code===value} disabled={loading} onChange={()=>choose(m)}/><b>{m.code}</b></label></td><td>{m.name}</td><td><span>{label(m.kind)}</span><small>{m.unit}</small></td></tr>)}</tbody></table>{!loading&&!error&&!rows.length&&<p>Filtrelere uygun ürün bulunamadı.</p>}</div>
 <div className="material-picker-footer"><span role="status">{loading?'Ürünler okunuyor…':rows.length.toLocaleString('tr-TR')+' / '+total.toLocaleString('tr-TR')+' ürün'}</span>{!error&&rows.length<total&&<button type="button" className="button secondary" disabled={loading} onClick={()=>setPage(loadedPage+1)}>Daha fazla göster</button>}<button type="button" className="button ghost" onClick={()=>{setKind('all');setCode('');setName('');setPage(1)}}>Filtreleri temizle</button></div></section>;
}
