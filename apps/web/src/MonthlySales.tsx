import {useEffect,useRef,useState} from 'react';
export default function MonthlySales({code,api,onClose}:{code:string;api:(path:string)=>Promise<any>;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[data,setData]=useState<any>(null),[error,setError]=useState(''),[year,setYear]=useState('');
 useEffect(()=>{dialog.current?.showModal();return()=>dialog.current?.close()},[]);
 useEffect(()=>{let live=true;api('/planning/sales?code='+encodeURIComponent(code)).then(d=>{if(live)setData(d)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[code,api]);
 const years:number[]=[...new Set<number>((data?.months??[]).map((m:any)=>m.year))];
 const today=data?new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date(data.readAt)):'';
 const rows=(year?[Number(year)]:years).flatMap(y=>Array.from({length:12},(_,n)=>{const month=12-n;return data.months.find((m:any)=>m.year===y&&m.month===month)??{year:y,month,sold:0,returned:0,net:0}})).filter(r=>`${r.year}-${String(r.month).padStart(2,'0')}`<=today.slice(0,7));
 const total=rows.reduce((a:any,r:any)=>({sold:a.sold+r.sold,returned:a.returned+r.returned,net:a.net+r.net}),{sold:0,returned:0,net:0});
 const fmt=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:4});
 return <dialog ref={dialog} className="production-progress monthly-sales" onCancel={onClose}><header><div><h2>Aylık satış miktarları</h2><b>{code}</b></div><button className="button secondary" onClick={onClose}>Kapat</button></header>
 {error?<p role="alert">{error}</p>:!data?<p role="status">Satışlar Mikro’dan okunuyor…</p>:<><p>{data.name}</p><p>Seçili test veritabanındaki satış hareketleri; iadeler düşülür. Miktar birimi: {data.unit}. Stok açılışı, sayım, üretim ve fason hareketleri satışa dahil edilmez.</p><div className="planning-toolbar"><label>Yıl <select value={year} onChange={e=>setYear(e.target.value)}><option value="">Tüm yıllar</option>{years.map(y=><option key={y}>{y}</option>)}</select></label><b>Net satış: {fmt(total.net)} {data.unit}</b></div>
 {!rows.length?<p>Bu üründe satış veya satış iadesi hareketi bulunamadı.</p>:<div className="planning-table"><table><thead><tr><th>Yıl / Ay</th><th>Satış</th><th>İade</th><th>Net satış</th></tr></thead><tbody>{rows.map((r:any)=><tr key={`${r.year}-${r.month}`}><td>{r.year} · {new Intl.DateTimeFormat('tr-TR',{month:'long'}).format(new Date(r.year,r.month-1,1))}</td><td>{fmt(r.sold)}</td><td>{fmt(r.returned)}</td><td><b>{fmt(r.net)}</b></td></tr>)}</tbody><tfoot><tr><td>Toplam</td><td>{fmt(total.sold)}</td><td>{fmt(total.returned)}</td><td>{fmt(total.net)}</td></tr></tfoot></table></div>}</>}
 </dialog>
}
