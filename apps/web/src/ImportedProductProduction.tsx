import {useCallback,useState} from 'react';
import ProductRouteEditor from './ProductRouteEditor';
import StockCardTransfer from './StockCardTransfer';
import MikroTransfer from './MikroTransfer';
import type {Role} from '@mci/core';

type Props={data:any;productId:string;api:(path:string,options?:RequestInit)=>Promise<any>;role:Role;notify:(text:string,error?:boolean)=>void;onBusy:(value:boolean)=>void;onDirty:(value:boolean)=>void;onCreated:()=>void};
export default function ImportedProductProduction({data,productId,api,role,notify,onBusy,onDirty,onCreated}:Props){
 const item=data.items[0],canWrite=role==='planlama';
 const [code,setCode]=useState(data.semiSuggestion?.code??''),[name,setName]=useState(data.semiSuggestion?.nameTr??'');
 const [tab,setTab]=useState<'route'|'semi'|'transfer'>('route'),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false),[quantity,setQuantity]=useState('1');
 const handleBusy=useCallback((value:boolean)=>{setBusy(value);onBusy(value)},[onBusy]);
 const handleDirty=useCallback((value:boolean)=>{setDirty(value);onDirty(value)},[onDirty]);
 async function create(){setBusy(true);onBusy(true);try{await api('/production/imported-semi',{method:'POST',body:JSON.stringify({productId,productRevision:item.productRevision,code,nameTr:name})});notify('İthal yarı mamul stok kartı ve 1:1 mamul kaplama bağlantısı oluşturuldu.');onCreated()}catch(e){notify((e as Error).message,true)}finally{setBusy(false);onBusy(false)}}
 return <section className={"imported-production"+(item.linked?" imported-production-linked":"")}><div className="info-box">İthal yarı mamul → Kaplama → Mamul. İthal yarı mamulde rota, operasyon veya tüketim reçetesi gerekmez. Blank oluşturulmaz.</div>
 {!item.linked?<div className="recipe-start"><h3>İthal yarı mamul stok kartı</h3><label className="field"><span>Yarı mamul stok kodu</span><input maxLength={25} value={code} onChange={e=>setCode(e.target.value)} disabled={!canWrite||busy}/></label><label className="field"><span>Yarı mamul adı</span><input maxLength={127} value={name} onChange={e=>setName(e.target.value)} disabled={!canWrite||busy}/></label><p>1 adet ithal yarı mamul, 1 adet mamulün kaplama reçetesine bağlanır. Önce yerel kayıt oluşur; Mikro aktarımı ayrıca önizlenir.</p><button className="button primary" disabled={!canWrite||busy||!code.trim()||!name.trim()} onClick={create}>İthal yarı mamul kartını oluştur</button></div>:<><p className="info-box"><b>{item.semi.code}</b> · {item.semi.nameTr}</p><nav className="erp-recipe-tabs" aria-label="İthal ürün üretim bölümleri">{([['route','Mamul kaplama rotası'],['semi','Yarı mamul stok kartını Mikro’ya aktar'],['transfer','Mamul ve kaplama bağlantısını Mikro’ya aktar']] as const).map(([id,label])=><button key={id} className={tab===id?'active':''} disabled={busy||dirty&&tab!==id} onClick={()=>setTab(id)}>{label}</button>)}</nav>
 <div className={'imported-production-view imported-view-'+tab}>
 {tab==='route'&&<ProductRouteEditor fixedStage="finished" blocked={busy} quantity={quantity} onQuantityChange={setQuantity} selection={null} onStageChange={()=>{}} productId={productId} api={api} role={role} notify={notify} onBusy={handleBusy} onDirty={handleDirty} onSaved={()=>{}}/>}
 {tab==='semi'&&canWrite&&<StockCardTransfer cardId={item.semi.id} api={api} onBusy={onBusy}/>}
 {tab==='transfer'&&canWrite&&<MikroTransfer productId={productId} embedded api={api} close={()=>setTab('route')} onBusy={onBusy}/>}
 </div></>}
 </section>;
}
