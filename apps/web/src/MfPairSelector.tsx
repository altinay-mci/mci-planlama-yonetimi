import {sortedDiameters} from './diameter-order';
import {useState} from 'react';
import type {DiameterPitch,SchemeConfig} from '@mci/core';
import {Search} from 'lucide-react';
import {toggleMfPairs} from './generation-selection';
const key=(pair:DiameterPitch)=>JSON.stringify([pair.diameter,pair.pitch]);
export default function MfPairSelector({config,value,onChange}:{config:SchemeConfig;value:DiameterPitch[];onChange:(pairs:DiameterPitch[])=>void}){
  const [query,setQuery]=useState('');const [selectedOnly,setSelectedOnly]=useState(false);
  const pitches=config.components.find(c=>c.key==='pitch')?.options??[];
  const selected=new Set(value.map(key));const selectedDiameters=new Set(value.map(p=>p.diameter));
  const visible=sortedDiameters(config.diameters).filter(d=>(!selectedOnly||selectedDiameters.has(d.key))&&d.label.toLocaleLowerCase('tr-TR').includes(query.trim().toLocaleLowerCase('tr-TR')));
  const targets=visible.flatMap(d=>pitches.map(p=>({diameter:d.key,pitch:p.id??p.code})));
  return <section className="mf-pairs">
    <div className="diameter-heading"><div><h3>Çap ve hatve eşleşmelerini seçin</h3><p><strong>{value.length} eşleşme</strong> · {selectedDiameters.size} çap · Her işaretli kutu bir çap–hatve çiftidir.</p></div><button className="text-button muted" onClick={()=>onChange([])}>Tüm seçimleri temizle</button></div>
    <div className="mf-pair-toolbar"><label className="search"><Search size={16}/><input aria-label="MF çap ara" placeholder="Çap ara, ör. M14" value={query} onChange={e=>setQuery(e.target.value)}/></label><label><input type="checkbox" checked={selectedOnly} onChange={e=>setSelectedOnly(e.target.checked)}/>Yalnız seçili çaplar</label><button className="text-button" disabled={!visible.length} onClick={()=>onChange(toggleMfPairs(value,targets,true))}>Görünenlerin tümünü seç</button></div>
    <div className="mf-pair-scroll"><table className="mf-pair-table"><thead><tr><th>Çap</th>{pitches.map(p=>{
      const id=p.id??p.code;const column=visible.map(d=>({diameter:d.key,pitch:id}));const all=column.length>0&&column.every(pair=>selected.has(key(pair)));
      return <th key={id}><label><input type="checkbox" aria-label={`${p.label} tüm görünen çaplar`} checked={all} disabled={!visible.length} onChange={()=>onChange(toggleMfPairs(value,column,!all))}/><span>{p.label}</span></label></th>;
    })}</tr></thead><tbody>{visible.map(d=>{
      const row=pitches.map(p=>({diameter:d.key,pitch:p.id??p.code}));const all=row.every(pair=>selected.has(key(pair)));
      return <tr key={d.key}><th><label><input type="checkbox" aria-label={`${d.label} tüm hatveler`} checked={all} onChange={()=>onChange(toggleMfPairs(value,row,!all))}/>{d.label}</label></th>{pitches.map(p=>{
        const pair={diameter:d.key,pitch:p.id??p.code};const checked=selected.has(key(pair));
        return <td key={pair.pitch} className={checked?'selected':''}><label><input type="checkbox" aria-label={`${d.label} × ${p.label}`} checked={checked} onChange={()=>onChange(toggleMfPairs(value,[pair],!checked))}/><span>{checked?'Seçili':'Seç'}</span></label></td>;
      })}</tr>;
    })}</tbody></table>{!visible.length&&<p className="muted">Bu filtrede çap bulunamadı.</p>}</div>
    <p className="muted small">Örnek: M06 satırında 0,50 ve 0,75; M14 satırında 1,00 ve 1,50 seçerseniz yalnız bu dört eşleşme oluşur. Seçili tolerans ve diğer çoklu özellikler bu eşleşmelere uygulanır. Farklı toleranslarda farklı eşleşmeler için bağımsız aile grupları ekleyebilirsiniz.</p>
  </section>;
}
