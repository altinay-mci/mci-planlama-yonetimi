import {useState} from 'react';
import {TriangleAlert} from 'lucide-react';
import type {RouteStep} from './route-selection';
import {durationText,missingBlankGrinding} from './route-timing';
import {minutesToSeconds,secondsToMinutes} from './duration-input';
type Props={stage:string;step:RouteStep;index:number;disabled:boolean;onChange:(key:'setupSeconds'|'runSeconds',value:string)=>void};
function DurationInputs({value,disabled,label,perPiece,onChange}:{value:number;disabled:boolean;label:string;perPiece:boolean;onChange:(value:string)=>void}){
 const [draft,setDraft]=useState<string|null>(null);
 return <div className="duration-unit-pair"><label><span>Dakika{perPiece?' / adet':''}</span><div className="unit-input"><input aria-label={label+' (dakika)'} inputMode="decimal" type="text" value={draft??secondsToMinutes(value)} disabled={disabled} onFocus={()=>setDraft(secondsToMinutes(value))} onBlur={()=>setDraft(null)} onChange={e=>{setDraft(e.target.value);const seconds=minutesToSeconds(e.target.value);onChange(Number.isNaN(seconds)?'':String(seconds))}}/><span>dk{perPiece?'/adet':''}</span></div></label><label><span>Saniye{perPiece?' / adet':''}</span><div className="unit-input"><input aria-label={label+(perPiece?' (saniye/adet)':' (saniye)')} type="number" min="0" max="2147483647" step="1" value={Number.isNaN(value)?'':value} disabled={disabled} onChange={e=>{setDraft(null);onChange(e.target.value)}}/><span>sn{perPiece?'/adet':''}</span></div></label></div>;
}
export default function RouteStepTiming({stage,step,index,disabled,onChange}:Props){
 const missing=step.operationCode.trim().toUpperCase()==='CG'&&missingBlankGrinding(stage,[step]);
 return <div className="route-step-timing"><div className="route-timing-field"><span>Hazırlık süresi</span><small>Operasyona başlarken bir kez</small><DurationInputs value={step.setupSeconds} disabled={disabled} label={`${index+1}. operasyon hazırlık süresi`} perPiece={false} onChange={value=>onChange('setupSeconds',value)}/><small>{Number.isInteger(step.setupSeconds)&&step.setupSeconds>=0?durationText(step.setupSeconds):'Süre girin'}</small></div><div className={`route-timing-field ${missing?'missing':''}`}><span>İşlem süresi · 1 adet</span><small>Üretilecek her adet için</small><DurationInputs value={step.runSeconds} disabled={disabled} label={`${index+1}. operasyon işlem süresi`} perPiece onChange={value=>onChange('runSeconds',value)}/>{missing?<small className="route-cg-missing"><TriangleAlert size={15}/>Süre eksik · Blank taşlama</small>:<small>{Number.isInteger(step.runSeconds)&&step.runSeconds>=0?durationText(step.runSeconds):'Süre girin'}</small>}</div><p className="duration-input-note">Dakika ve saniye aynı süreyi gösterir. Dakika girişi en yakın tam saniyeye çevrilir.</p></div>;
}
