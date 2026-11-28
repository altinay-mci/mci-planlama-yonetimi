import {useEffect,useRef,useState} from 'react';
import {useOffline} from './OfflineContext';
type Api=(path:string,options?:RequestInit)=>Promise<any>;
export function DeleteWorkOrderDialog({job,api,onClose,onDone}:{job:string;api:Api;onClose:()=>void;onDone:(message:string)=>void}){
 const ref=useRef<HTMLDialogElement>(null),offline=useOffline();
 const [preview,setPreview]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{ref.current?.showModal();return()=>ref.current?.close()},[]);
 const inspect=async()=>{setBusy(true);setError('');setPreview(null);try{setPreview(await api('/planning/jobs/delete-preview',{method:'POST',body:JSON.stringify({job})}))}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
 const remove=async()=>{if(!preview||busy)return;setBusy(true);setError('');try{const result=await api('/planning/jobs/delete-confirm',{method:'POST',body:JSON.stringify({id:preview.id})});onDone(result.message)}catch(e){setPreview(null);setError((e as Error).message)}finally{setBusy(false)}};
 return <dialog ref={ref} className="monitor-close-dialog" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><header><div><h2>İş emrini sil</h2><b>{job}</b><small>Seçili Mikro firması</small></div><button className="button ghost" disabled={busy} onClick={onClose}>Vazgeç</button></header><p>Üretim ve stok hareketi bulunmayan iş emri silinebilir. Bağlı üretim talep fişi de silinir. Ürün kartı ve ana reçete korunur.</p>{offline.enabled&&<p role="alert">Silme için Mikro bağlantısı gerekli.</p>}{error&&<p role="alert" className="monitor-error">{error}</p>}{preview&&<div className="info-box"><b>{preview.name}</b><p>{preview.materials} malzeme satırı · {preview.operations} operasyon</p>{preview.warnings.map((w:string)=><p key={w}>{w}</p>)}</div>}<footer><button className="button secondary" disabled={busy||offline.enabled} onClick={inspect}>{busy?'Kontrol ediliyor…':'Silmeyi kontrol et'}</button>{preview&&<button className="button secondary monitor-delete-button" disabled={busy||offline.enabled} onClick={remove}>İş emrini sil</button>}</footer></dialog>;
}
