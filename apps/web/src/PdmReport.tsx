import {useEffect,useState} from 'react';
import {ArrowUpRight,FileSpreadsheet,Info,LoaderCircle,RefreshCw,TriangleAlert} from 'lucide-react';
type Row={id:string;code:string;nameTr:string;articleCode:string;shortCode:string;orderCode:string;sheet:string|null;row:string|null};
type Group={key:string;count:number;products:Row[];articleCodes?:string[];shortCodes?:string[]};
type Report={sharedCodes:Group[];familyConflicts:Group[];affectedProducts:number;imported:null|{total:number;sourceName:string;importedAt:string;sheets:{name:string;count:number}[];notes:{code:string;sheet:string;row:number;notes:string[]}[]}};
export default function PdmReport({api,open}:{api:(path:string)=>Promise<any>;open:(id:string)=>void}){
  const [report,setReport]=useState<Report|null>(null);const [tab,setTab]=useState<'shared'|'families'>('shared');const [error,setError]=useState('');const [reload,setReload]=useState(0);
  useEffect(()=>{let live=true;setError('');api('/reports/pdm').then(r=>{if(live)setReport(r)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[api,reload]);
  const groups=report?(tab==='shared'?report.sharedCodes:report.familyConflicts):[];
  return <>
    <div className="page-heading"><div><div className="eyebrow">PDM · VERİ KONTROLÜ</div><h1>Article ve kısa kod kontrolü.</h1><p>Eski kodlar aynen korundu. Çelişkili kayıtları inceleyin; hangi kodun doğru olduğuna yazılım karar vermez.</p></div><button className="button secondary" onClick={()=>setReload(n=>n+1)}><RefreshCw size={16}/>Raporu yenile</button></div>
    {error?<div className="connection-banner"><TriangleAlert size={18}/>{error}</div>:!report?<div className="panel loading"><LoaderCircle className="spin"/>Kontrol raporu hazırlanıyor…</div>:<>
      <div className="pdm-summary"><div><FileSpreadsheet size={22}/><span><strong>{report.imported?`${report.imported.total.toLocaleString('tr-TR')} ürün aktarıldı`:'Henüz PDM aktarımı yok'}</strong><small>{report.imported?.sourceName}{report.imported&&` · ${new Date(report.imported.importedAt).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}`}</small></span></div><span className="badge amber">{report.affectedProducts} kayıt kontrol bekliyor</span></div>
      <div className="pdm-check-tabs">
        <button className={tab==='shared'?'current':''} onClick={()=>setTab('shared')}><strong>{report.sharedCodes.length}</strong><span>Farklı article’da aynı kısa kod<small>{report.sharedCodes.reduce((n,g)=>n+g.count,0)} ürün</small></span></button>
        <button className={tab==='families'?'current':''} onClick={()=>setTab('families')}><strong>{report.familyConflicts.length}</strong><span>Aynı article’da farklı kısa kodlar<small>{report.familyConflicts.reduce((n,g)=>n+g.count,0)} ürün</small></span></button>
      </div>
      <div className="info-box"><Info size={18}/><span>Bu rapor mevcut ürünler üzerinden yeniden hesaplanır. Üretim koduna tıklayarak kaydı açabilirsiniz. Sıfırla başlayan eski kısa kodlar korunur; tek başına hata sayılmaz. 181 ile başlayan eski özel ürünler article/kısa kod kontrolünün dışındadır.</span></div>
      {!groups.length?<div className="panel empty-state"><h3>Bu başlıkta çelişki bulunmuyor.</h3></div>:groups.map(group=><section className="panel pdm-check-group" key={group.key}>
        <div className="panel-heading"><div><div className="eyebrow">{tab==='shared'?'ORTAK KISA İSİM KODU':'ARTICLE AİLESİ'}</div><h2 className="code">{group.key}<span className="count-pill">{group.count} ürün</span></h2><p>{tab==='shared'?`Article kodları: ${group.articleCodes?.join(' · ')}`:`Kullanılan kısa kodlar: ${group.shortCodes?.join(' · ')}`}</p></div><span className="badge amber">Kontrol gerekli</span></div>
        <div className="table-scroll"><table className="product-table"><thead><tr><th>ÜRETİM KODU</th><th>ARTICLE KODU</th><th>KISA İSMİ</th><th>SİPARİŞ KODU</th><th>ÜRÜN ADI / KAYNAK</th><th/></tr></thead><tbody>{group.products.map(product=><tr key={product.id} tabIndex={0} onClick={()=>open(product.id)} onKeyDown={e=>{if(e.key==='Enter')open(product.id)}}><td><b className="code">{product.code}</b></td><td className="code">{product.articleCode}</td><td><b className="pdm-short-code">{product.shortCode}</b></td><td className="code">{product.orderCode}</td><td><strong className="product-name">{product.nameTr||'Kaynakta ürün adı boş'}</strong><small>{product.sheet?`${product.sheet}${product.row?' · Satır '+product.row:''}`:'Uygulamada oluşturuldu'}</small></td><td><ArrowUpRight size={16}/></td></tr>)}</tbody></table></div>
      </section>)}
      {!!report.imported?.notes.length&&<section className="panel pdm-import-notes"><h2>Aktarım notları</h2>{report.imported.notes.map(note=><div key={note.code}><b className="code">{note.code}</b><span>{note.sheet} · Satır {note.row}</span><p>{note.notes.join(' ')}</p></div>)}</section>}
    </>}
  </>;
}

