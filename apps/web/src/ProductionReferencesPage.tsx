import {useCallback,useEffect,useState} from 'react';
import {RefreshCw} from 'lucide-react';
import type {Role} from '@mci/core';
import ProductionReferenceForm from './ProductionReferenceForm';
import type {RouteReferences} from './route-selection';
export default function ProductionReferencesPage({api,role,onClose}:{api:(p:string,o?:RequestInit)=>Promise<any>;role:Role;onClose:()=>void}){
 const [refs,setRefs]=useState<RouteReferences|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[formBusy,setFormBusy]=useState(false);
 const load=useCallback(async(refresh=false)=>{setError('');setBusy(true);try{if(refresh)await api('/production/references/refresh',{method:'POST',body:'{}'});setRefs(await api('/production/references'));}catch(e){setError((e as Error).message);try{setRefs(await api('/production/references'))}catch{}}finally{setBusy(false)}},[api]);useEffect(()=>{void load(role==='planlama')},[load,role]);
 return <section><div className="page-heading"><div><div className="eyebrow">Planlama · Tanım yönetimi</div><h1>Üretim tanımları</h1><p>Operasyonlar, üretim yeri bağlantıları, iş merkezi, makine ve grup kartları.</p></div><button className="button secondary" disabled={busy||formBusy||role!=='planlama'} onClick={()=>load(true)}><RefreshCw size={16}/>{busy?'Tanımlar yenileniyor…':'Mikro’dan tanımları yenile'}</button></div>{error&&<p role="alert">{error} Yerel kayıtlar korunuyor.</p>}{refs?<ProductionReferenceForm refs={refs} disabled={role!=='planlama'||busy} api={api} onCatalog={setRefs} onApply={()=>{}} onBusy={setFormBusy} onClose={onClose}/>:!error&&<p>Tanımlar yükleniyor…</p>}</section>;
}
