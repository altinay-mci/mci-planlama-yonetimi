import type {CSSProperties} from 'react';
import {PackageCheck,Boxes,Truck,Factory,ChevronRight} from 'lucide-react';
import type {salesOrderRows} from './sales-order-model';
import type {SalesColumnId} from '../../../packages/core/src/sales-view-preferences';
import {salesCoverage} from './sales-coverage';
import {planningNumber as fmt} from './planning-snapshot';
import {salesDate as date} from './sales-column-filters';
import {SalesStatus} from './SalesStatus';
import {SalesFasonCell,SalesProductionCell} from './SalesSupplyCells';
import './sales-coverage.css';

type Entry=ReturnType<typeof salesOrderRows>[number];
const icons={finished:PackageCheck,semi:Boxes,fason:Truck,production:Factory,purchase:Truck};
export default function SalesCoverageCards({rows,visible,widths,activeId,onSelect,onDetails,onJob,progress,loading,progressError='',today}:{rows:Entry[];visible:SalesColumnId[];widths:Record<SalesColumnId,number>;activeId?:string;onSelect:(id:string)=>void;onDetails:(entry:Entry)=>void;onJob:(id:string,code:string)=>void;progress:Map<string,any>;loading:boolean;progressError?:string;today:string}){
 const show=(id:SalesColumnId)=>visible.includes(id),fieldStyle=(id:SalesColumnId):CSSProperties=>({width:widths[id],maxWidth:'100%'}),sourcesShown=['finished','semi','fason','production'].some(id=>show(id as SalesColumnId));
 return <div className="sales-coverage-list" role="list" aria-label="Sipariş karşılama çizgileri">{rows.map(e=>{
  const segments=salesCoverage(e),shown=segments.filter(s=>s.id==='missing'||s.id==='purchase'||show(s.id)),hidden=segments.filter(s=>s.id!=='missing'&&s.id!=='purchase'&&!show(s.id)).reduce((n,s)=>n+s.quantity,0),quantityFields=[['quantity','Sipariş',e.order.quantity],['delivered','Sevk',e.order.delivered],['remaining','Kalan',e.order.remaining]] as const;
  return <article key={e.order.id} role="listitem" aria-label={'Sipariş '+e.order.number} className="sales-coverage-card" data-selected={activeId===e.order.id} onClick={()=>onSelect(e.order.id)}>
   <header className="coverage-card-heading"><div className="coverage-identity">
    {(show('order')||show('due'))&&<div className="coverage-order-line">{show('order')&&<button className="coverage-order" style={fieldStyle('order')} onClick={()=>onDetails(e)}>{e.order.number}<ChevronRight size={14}/></button>}{show('due')&&<span className="coverage-due" style={fieldStyle('due')}>Termin <b>{date(e.order.due)}</b></span>}</div>}
    {show('customer')&&<button className="coverage-customer" style={fieldStyle('customer')} onClick={()=>onDetails(e)}>{e.order.customer.replace(/^\s*\d+(?:\.\d+)+\s*[·•]\s*/u,'')}</button>}
    {show('product')&&<button className="coverage-product" style={fieldStyle('product')} onClick={()=>onDetails(e)} title={e.product?.name}><span>{e.order.code}{e.product?.shortCode?' · '+e.product.shortCode:''}</span></button>}
   </div>{show('status')&&<div className="coverage-state" style={fieldStyle('status')}><SalesStatus state={e.state} onClick={()=>onDetails(e)}/></div>}</header>
   {e.product?.procurementType==='purchased'&&<p className="coverage-procurement">Hazır alınan / ithal mamul · Satın alma ihtiyacı: <b>{fmt(e.purchaseNeed)}</b> adet{e.purchaseIncoming>0&&<> · Beklenen satın alma: <b>{fmt(e.purchaseIncoming)}</b> adet</>}</p>}
   <div className="coverage-card-body">
    {quantityFields.some(([id])=>show(id))&&<dl className="coverage-quantities">{quantityFields.filter(([id])=>show(id)).map(([id,label,n])=><div key={id} data-field={id} style={fieldStyle(id)} className={id==='remaining'?'remaining':''}><dt>{label}</dt><dd>{fmt(n)}</dd></div>)}</dl>}
    {sourcesShown&&<div className="coverage-sources"><div className="coverage-track" role="img" aria-label={'Kalan miktarın karşılığı: '+shown.filter(s=>s.quantity>0).map(s=>s.label+' '+fmt(s.quantity)+' adet').join(', ')+(hidden>0?', gizli alanlar '+fmt(hidden)+' adet':'')}>
     {shown.filter(s=>s.quantity>0).map(s=><span key={s.id} className={'coverage-segment '+s.id} style={{width:s.percent+'%'}}/>)}{hidden>0&&e.order.remaining>0&&<span className="coverage-segment hidden-source" style={{width:hidden/e.order.remaining*100+'%'}}/>}
    </div><div className="coverage-legend">{shown.filter(s=>s.quantity>0).map(s=>{if(s.id==='missing')return <span key={s.id} className="coverage-missing"><i className="coverage-dot missing"/>{s.label} <b>{fmt(s.quantity)}</b></span>;const Icon=icons[s.id];return <button key={s.id} className={'coverage-source '+s.id} style={s.id==='purchase'?undefined:fieldStyle(s.id)} onClick={()=>onDetails(e)} aria-label={s.label+' '+fmt(s.quantity)+' adet; stok detaylarını aç'}><i className={'coverage-dot '+s.id}/><Icon size={13}/><span>{s.id==='semi'?'Yarı mamul':s.label}</span><b>{fmt(s.quantity)}</b></button>})}{hidden>0&&<span className="coverage-missing"><i className="coverage-dot hidden-source"/>Gizli alanlar</span>}</div>{show('semi')&&e.uncoatedUsed>0&&<small className="coverage-uncoated">Yarı mamul / kaplamasız payının {fmt(e.uncoatedUsed)} adedi kaplamasız mamul stokudur.</small>}</div>}
   </div>
   {(show('fason')&&e.fasonSources.length>0||show('production')&&e.production.length>0)&&<div className="coverage-job-lines">{show('fason')&&e.fasonSources.length>0&&<section className="coverage-fason" style={fieldStyle('fason')} aria-label="Fason çıkış ve bekleme bilgileri"><SalesFasonCell entry={e} onJob={onJob} today={today}/></section>}{show('production')&&e.production.length>0&&<section className="coverage-production" style={fieldStyle('production')} aria-label="Üretim operasyon yüzdeleri"><SalesProductionCell entry={e} onJob={onJob} progress={progress} loading={loading} error={progressError}/></section>}</div>}
  </article>;
 })}{!rows.length&&<div className="sales-focus-empty">Filtrelere uygun sipariş bulunamadı. Filtreleri temizleyebilirsiniz.</div>}</div>;
}
