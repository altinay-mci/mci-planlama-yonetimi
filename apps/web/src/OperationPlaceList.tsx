import {Trash2} from 'lucide-react';
import type {RouteReferences} from './route-selection';

export function operationPlaceText(place:{workCenterType:'center'|'group';workCenterCode:string},refs:RouteReferences){
 const reference=(place.workCenterType==='group'?refs.groups:refs.workCenters).find(r=>r.code===place.workCenterCode);
 return (place.workCenterType==='group'?'İş merkezi grubu':'İş merkezi')+' · '+place.workCenterCode+(reference?' · '+reference.name:'');
}

export default function OperationPlaceList({items,refs,selectedId,disabled,onEdit,onRetry,onDelete,onApply}:{items:any[];refs:RouteReferences;selectedId?:string;disabled:boolean;onEdit:(item:any)=>void;onRetry:(item:any)=>void;onDelete:(item:any)=>void;onApply?:((item:any)=>void)}){
 if(!items.length)return <p className="muted small">Bu operasyona bağlı üretim yeri yok. İş merkezi veya iş merkezi grubu seçerek kaydedebilirsiniz.</p>;
 return <div aria-label="Bağlı üretim yerleri"><h4>Bağlı üretim yerleri</h4>{items.map(item=><div className="info-box" key={item.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
  <div><strong>{operationPlaceText(item,refs)}</strong><p className="muted small">{item.pendingFields&&Object.keys(item.pendingFields).length||!item.mikroSync?'Mikro aktarımı bekliyor':'Mikro’da kayıtlı'}{item.id===selectedId?' · Düzenleniyor':''}</p></div>
  <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{item.baselineHash&&<button className="button secondary" disabled={disabled} onClick={()=>onEdit(item)}>Düzenle</button>}<button className="button secondary" disabled={disabled} onClick={()=>onRetry(item)}>Mikro’ya aktar / doğrula</button><button className="button danger-outline" disabled={disabled} onClick={()=>onDelete(item)}><Trash2 size={15}/>Sil</button>{onApply&&<button className="button secondary" disabled={disabled} onClick={()=>onApply(item)}>Seçili rotaya uygula</button>}</div>
 </div>)}</div>;
}
