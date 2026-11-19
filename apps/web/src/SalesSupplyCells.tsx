import {ChevronRight,Clock3,ExternalLink,Truck} from 'lucide-react';
import {planningNumber as fmt} from './planning-snapshot';
import {salesDepartures,salesDate} from './sales-column-filters';
import type {salesOrderRows} from './sales-order-model';
type Entry=ReturnType<typeof salesOrderRows>[number];
export function SalesFasonCell({entry:e,onJob,today}:{entry:Entry;onJob:(id:string,code:string)=>void;today:string}){
 if(!e.fasonSources.length)return <span className="sales-cell-empty">Fason iş emri yok</span>;
 return <div className="sales-fason-cards">{e.fasonSources.map(s=>{const departures=salesDepartures({...e,fasonSources:[s]},today);return <div className="sales-fason-card" key={s.id+s.code}><button className="sales-fason-job" onClick={()=>onJob(s.id,s.code)} title={s.id+' iş emrini aç'}><Truck size={14}/><b>{fmt(s.allocated)} <small>adet</small></b><span>{s.id}</span><ExternalLink size={12}/></button>{departures.length?<div className="sales-departure-tags">{departures.map(d=>{const days=d.days;return <span className="sales-departure-record" key={d.id} title={(d.contractorName||d.contractorCode||'Fason çıkışı')+' · Çıkış fişi miktarı: '+fmt(d.quantity)+' '+d.unit}><span>Çıkış <b>{salesDate(d.date)}</b></span><strong className="sales-days-badge" title="Fasona çıkıştan bugüne geçen takvim günü"><Clock3 size={11}/>{days===null?'Tarih kontrolü':days+' gün'}</strong></span>})}</div>:<span className="sales-dispatch-pending"><Clock3 size={12}/>Sevk bekliyor · çıkış fişi yok</span>}</div>})}</div>;
}
export function productionOperationLabel(job:any,status:number|undefined,loading:boolean,error=''){
 if(job){if(job.currentOperation)return job.currentOperation;if(job.progress?.stage)return job.progress.stage;return job.operations?.length?'Operasyonlar yüklendi':'Bu iş emrinde rota planı bulunamadı';}
 if(loading)return 'Operasyonlar okunuyor…';
 if(error)return 'Mikro’dan güncel operasyon bilgisi okunamadı';
 if(status===0)return 'Planlanan iş emri · operasyon özeti bulunamadı';
 return 'Bu iş emrinin operasyon özeti bulunamadı';
}
export function SalesProductionCell({entry:e,progress,loading,onJob,error=''}:{entry:Entry;progress:Map<string,any>;loading:boolean;onJob:(id:string,code:string)=>void;error?:string}){
 if(!e.production.length)return <span className="sales-cell-empty">İş emri yok</span>;
 return <div className="sales-production-cards">{e.production.map(s=>{const j=progress.get(s.id+'\0'+s.code),percent=typeof j?.progress?.percent==='number'&&Number.isFinite(j.progress.percent)?Math.max(0,Math.min(100,j.progress.percent)):null;return <button className="sales-production-card" key={s.id+s.code} onClick={()=>onJob(s.id,s.code)} title={s.id+' · Operasyonları ve tamamlama fişlerini aç'}><span className="sales-production-top"><b>{fmt(s.allocated)} <small>adet</small></b><span>{s.status===0?'Planlanan iş emri':s.status===1?'Üretimde':j?'Üretimde':'İş emri payı'}</span><strong className="sales-production-percent">{percent===null?(loading?'…':'—'):'%'+fmt(percent,1)}</strong><ChevronRight size={13}/></span>{percent!==null&&<span className="sales-production-track" aria-label={percent===null?'İlerleme bilgisi yok':'Genel ilerleme yüzde '+percent}><i style={{width:(percent??0)+'%'}}/></span>}<span className="sales-production-operation">{productionOperationLabel(j,s.status,loading,error)}{error&&j&&<small> · Son okunan ilerleme</small>} <small>· {s.id}</small></span>{j?.operations?.length>0&&<span className="sales-operation-pills">{j.operations.map((o:any,i:number)=><span key={String(o.phase??i)+':'+i} className={typeof o.percent==='number'&&o.percent>=100?'done':typeof o.percent==='number'&&o.percent>0?'running':'pending'} title={o.operationName||o.operation}><span>{o.operation}</span><b>{typeof o.percent==='number'&&Number.isFinite(o.percent)?'%'+fmt(o.percent,1):'—'}</b></span>)}</span>}</button>})}</div>;
}
