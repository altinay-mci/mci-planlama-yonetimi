import {Clock3,TriangleAlert} from 'lucide-react';
import type {RouteStep} from './route-selection';
import {durationText,routeTiming} from './route-timing';
type Props={sourceUnverified?:boolean;stage:string;steps:RouteStep[];quantity:string;onQuantity:(value:string)=>void;disabled:boolean};
const number=new Intl.NumberFormat('tr-TR');
function TimeValue({value}:{value:number|null}){return value===null?<strong>Hesaplanamadı</strong>:<><strong>{number.format(value)} <small>sn</small></strong><span>{durationText(value)}</span></>}
export default function RouteTimingSummary({sourceUnverified=false,stage,steps,quantity,onQuantity,disabled}:Props){
 const timing=routeTiming(stage,steps,Number(quantity));
 return <section className="route-time-summary" aria-label="Rota süre özeti"><div className="route-time-summary-heading"><div><Clock3 size={19}/><h4>Hazırlık ve işlem süreleri</h4></div><label className="field"><span>Planlanacak miktar (adet)</span><input aria-label="Süre hesabı için planlanacak miktar" type="number" min="1" max="1000000" step="1" value={quantity} disabled={disabled} onChange={e=>onQuantity(e.target.value)}/></label></div>
 <div className="route-time-totals"><div><small>Hazırlık · bir kez</small><TimeValue value={timing.setupSeconds}/></div><div><small>İşlem · 1 adet</small><TimeValue value={timing.runSecondsPerPiece}/></div><div><small>İşlem · seçilen miktar</small><TimeValue value={timing.processingSeconds}/></div><div className={timing.complete?'route-plan-total':'route-plan-total incomplete'}><small>{sourceUnverified?'Kaynak süreleri · kontrol gerekli':timing.complete?'Hazırlık dahil plan süresi':'Eksik süreler hariç ara toplam'}</small><TimeValue value={timing.totalSeconds}/></div></div>
 {timing.missingGrinding&&<div className="info-box amber route-time-warning" role="status"><TriangleAlert size={18}/><span><b>Blank taşlama süresi eksik.</b> {steps.some(s=>s.operationCode.trim().toUpperCase()==='CG')?'CG işlem süresi sıfır veya boş kayıtlı.':'CG operasyonu henüz tanımlı değil.'} Taşlama süresi tamamlanana kadar hesap tam üretim süresini göstermez.</span></div>}
 {!steps.length&&!timing.missingGrinding&&<p className="muted small">Operasyonlar tanımlanmadan plan süresi tamamlanmış sayılmaz.</p>}
 {!timing.valid&&<p className="production-error">Miktarı pozitif tam sayı olarak girin ve süre alanlarını kontrol edin. Güvenli hesap sınırını aşan toplam gösterilmez.</p>}
 <p className="route-time-formula">Plan hesabı = hazırlık toplamı + (1 adet işlem toplamı × miktar). Miktar değişikliği yalnız bu hesabı etkiler; reçete, rota veya iş emri kaydı oluşturmaz.</p><p className="muted small">Yalnız seçili aşamayı kapsar. Kaynak, yerel rotanın süreleridir; bu hesap Mikro’nun hazırlık hariç SQL tahmini ve takvim/teslim süresi hesabından ayrıdır.</p>
 </section>;
}
