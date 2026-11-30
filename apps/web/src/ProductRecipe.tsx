import ImportedProductProduction from './ImportedProductProduction';
import MikroTransfer from './MikroTransfer';
import {useCallback,useEffect,useRef,useState} from 'react';
import {LoaderCircle,Plus,RefreshCw,X} from 'lucide-react';
import SpecialProductionStart from './SpecialProductionStart';
import ProductDefinitions from './ProductDefinitions';
import ProductRouteEditor from './ProductRouteEditor';
import BlankRecipeEditor from './BlankRecipeEditor';
import ProductionFlow from './ProductionFlow';
import type {FlowStage,FlowSelection} from './production-flow';
import type {Role} from '@mci/core';
import {useAccess} from './access';
type Props={productId:string;api:(path:string,options?:RequestInit)=>Promise<any>;role:Role;onRoleChange:(role:Role)=>void;notify:(text:string,error?:boolean)=>void;close:()=>void;changed?:()=>void};
type View='route'|'raw'|'cards'|'flow'|'transfer';
const views:Record<View,string>={route:'Rota ve operasyonlar',raw:'Hammadde reçetesi',cards:'Ürün tanıtım kartları',flow:'Görsel akış',transfer:'Mikro’ya aktar'};
export default function ProductRecipe({productId,api,role,onRoleChange,notify,close,changed}:Props){
 const access=useAccess();const [view,setView]=useState<View>('route');
 const [flowRefresh,setFlowRefresh]=useState(0),[flowStage,setFlowStage]=useState<FlowStage|'raw'>('blank'),[flowSelection,setFlowSelection]=useState<FlowSelection|null>(null),[quantity,setQuantity]=useState('1');
 const [definitionDirty,setDefinitionDirty]=useState(false),[routeDirty,setRouteDirty]=useState(false),[recipeDirty,setRecipeDirty]=useState(false);
 const [data,setData]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const dirty=definitionDirty||routeDirty||recipeDirty,locked=busy||dirty;
 const handleRecipeDirty=useCallback((value:boolean)=>{setRecipeDirty(value)},[]);
 const handleRouteDirty=useCallback((value:boolean)=>{setRouteDirty(value)},[]);
 const handleDefinitionDirty=useCallback((value:boolean)=>{setDefinitionDirty(value)},[]);
 const closeButton=useRef<HTMLButtonElement>(null),item=data?.items[0],canWrite=role==='planlama';
 const post=(path:string,body:unknown)=>api('/production/'+path,{method:'POST',body:JSON.stringify(body)});
 const load=useCallback(async()=>{setLoading(true);setError('');try{setData(await api('/production/products/'+productId))}catch(e){setError((e as Error).message)}finally{setLoading(false)}},[api,productId]);
 useEffect(()=>{load()},[load]);
 useEffect(()=>{if(data?.purchased)setView('transfer')},[data?.purchased]);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';closeButton.current?.focus();return()=>{document.body.style.overflow=overflow;previous?.focus()}},[]);
 function selectFlow(stage:FlowStage|'raw',index?:number){if(locked)return;setFlowStage(stage);setView(stage==='raw'?'raw':'route');if(stage!=='raw')setFlowSelection(previous=>({stage,index,key:(previous?.key??0)+1}));}
 const routeSaved=()=>{setFlowSelection(null);setFlowRefresh(value=>value+1)};
 async function create(){setBusy(true);try{await post('derive',{productIds:[productId],ruleVersion:data.ruleVersion,productRevisions:{[productId]:item.productRevision}});await load();changed?.();notify('Ürünün üretim kartları ve reçete bağlantıları oluşturuldu.')}catch(e){notify((e as Error).message,true)}finally{setBusy(false)}}
 return <div className="modal-backdrop erp-recipe-backdrop" onKeyDown={e=>{if(e.key==='Escape'&&!locked){e.stopPropagation();close()}if(e.key==='Tab'){const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')).filter(n=>n.getClientRects().length>0),first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}}}>
 <section className="modal product-recipe-modal erp-recipe-modal" role="dialog" aria-modal="true" aria-labelledby="product-recipe-title">
 <div className="modal-header erp-recipe-header"><div><div className="eyebrow">ÜRETİM YÖNETİMİ</div><h2 id="product-recipe-title">Reçete ve rota</h2></div><div className="erp-recipe-access"><select aria-label="Reçete çalışma alanı" value={role} disabled={locked||access.roles.length===1} onChange={e=>onRoleChange(e.target.value as Role)}><option value="planlama" disabled={!access.roles.includes('planlama')}>Planlama</option><option value="arge" disabled={!access.roles.includes('arge')}>Ar-Ge · Görüntüleme</option></select><button ref={closeButton} className="icon-button" aria-label="Reçete penceresini kapat" disabled={locked} onClick={close}><X size={20}/></button></div></div>
 {item&&<div className="erp-product-bar"><strong className="code">{item.finishedCode}</strong><span title={item.finishedName}>{item.finishedName}</span><span className={canWrite?'badge green':'badge amber'}>{canWrite?'Düzenleme':'Görüntüleme'}</span></div>}
 <nav className="erp-recipe-tabs" aria-label="Reçete ve rota bölümleri">{(Object.entries(views) as [View,string][]).filter(()=>!data?.purchased).map(([key,label])=><button key={key} aria-pressed={view===key} className={view===key?'active':''} disabled={locked&&view!==key} onClick={()=>setView(key)}>{label}</button>)}</nav>
 <div className="erp-recipe-workspace" aria-busy={busy||loading}>
 {loading?<div className="loading"><LoaderCircle size={18} className="spin"/>Üretim verileri yükleniyor…</div>:error?<div className="info-box amber" role="alert">{error}<button className="button secondary" onClick={load}>Tekrar dene</button></div>:data?.purchased?<ImportedProductProduction data={data} productId={productId} api={api} role={role} notify={notify} onBusy={setBusy} onDirty={handleRouteDirty} onCreated={()=>{load();changed?.()}}/>:item?.error?<div className="info-box amber" role="alert">{item.error}</div>:item&&!item.linked?<div className="recipe-start erp-production-start">{data.special?<SpecialProductionStart productId={productId} productRevision={item.productRevision} code={item.finishedCode} canWrite={canWrite} api={api} notify={notify} onBusy={setBusy} onCreated={()=>{load();changed?.()}}/>:<div className="recipe-start"><p>Önce bu ürünün üretim kartlarını ve reçete bağlantılarını oluşturun.</p><button className="button primary" disabled={busy||!canWrite} onClick={create}><Plus size={16}/>Bu ürünün reçetelerini oluştur</button></div>}</div>:item&&<>
 <div className="erp-recipe-panel erp-route-panel" hidden={view!=='route'}><ProductRouteEditor blocked={definitionDirty||recipeDirty} quantity={quantity} onQuantityChange={setQuantity} selection={flowSelection} onStageChange={setFlowStage} key={productId} productId={productId} api={api} role={role} notify={notify} onBusy={setBusy} onDirty={handleRouteDirty} onSaved={routeSaved}/></div>
 <div className="erp-recipe-panel" hidden={view!=='raw'}><div className="erp-recipe-chain"><span>Hammadde → <b>{item.blank.code}</b></span><span>1 Blank → 1 yarı mamul → 1 mamul</span></div><BlankRecipeEditor key={`${productId}-${data.blankRecipe?.revision??0}`} data={data} api={api} role={role} blocked={routeDirty||definitionDirty} notify={notify} onBusy={setBusy} onDirty={handleRecipeDirty} onSaved={()=>load()}/></div>
 <div className="erp-recipe-panel" hidden={view!=='cards'}>{data.productDefinitions?.length>0&&<ProductDefinitions key={data.productDefinitions.map((d:any)=>d.stage+':'+d.revision).join(',')} productId={productId} items={data.productDefinitions} canWrite={canWrite} blocked={busy||routeDirty||recipeDirty} api={api} onBusy={setBusy} onDirty={handleDefinitionDirty} onSaved={()=>load()} notify={notify}/>}</div>
 <div className="erp-recipe-panel erp-tree-panel" hidden={view!=='flow'}>{view==='flow'&&<ProductionFlow productId={productId} data={data} api={api} quantity={quantity} onQuantity={setQuantity} selected={flowStage} onSelect={selectFlow} locked={locked} refreshKey={flowRefresh}/>}</div>
 <div className="erp-recipe-panel" hidden={view!=='transfer'}>{view==='transfer'&&(canWrite?<MikroTransfer embedded onBusy={setBusy} productId={productId} api={api} close={()=>setView('route')}/>:<div className="info-box">Mikro’ya aktarım Planlama yetkisi gerektirir.</div>)}</div>
 </>}
 </div><div className="modal-footer erp-recipe-footer"><span role="status">{busy?'Kayıt işlemi sürüyor…':dirty?'Kaydedilmemiş değişiklik var · Kaydedin veya geri alın.':canWrite?'Mikro’ya aktarım: üstteki aktarım sekmesini kullanın':'Görüntüleme · Ar-Ge'}</span><button className="button ghost" disabled={locked||loading} onClick={load}><RefreshCw size={14}/>Yenile</button><button className="button secondary" disabled={locked} onClick={close}>Kapat</button></div>
 </section></div>;
}
