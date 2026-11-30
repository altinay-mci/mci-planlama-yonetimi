import type {SchemeConfig} from '@mci/core';

export default function FormCompatibilityEditor({config,onChange}:{config:SchemeConfig;onChange:(patch:Partial<SchemeConfig>)=>void}){
  if(config.components.find(c=>c.key==='mainGroup')?.fixed==='182')return <div className="info-box">El kılavuzlarında A, B, C, D, E ve F formları kanal tipinden bağımsız seçilebilir. Form seçeneklerini Kod parçaları bölümünden düzenleyebilirsiniz.</div>;
  const flutes=config.components.find(c=>c.key==='flute')?.options??[];
  const forms=config.components.find(c=>c.key==='form')?.options??[];
  const rules=config.formCompatibility;
  if(!flutes.length||!forms.length)return <p className="muted">Eşleşme tanımlamak için kanal ve form seçenekleri ekleyin.</p>;
  return <>
    <h3>Form ve kanal uyumluluğu</h3>
    <p className="muted small">Her kanal için kullanılabilecek formları işaretleyin. Toplu oluşturmada yalnız eşleşen kombinasyonlar üretilir. Her kanalda en az bir form seçilmelidir.</p>
    {!rules?<button className="button secondary" onClick={()=>onChange({formCompatibility:Object.fromEntries(flutes.map(flute=>[flute.id??flute.code,forms.map(form=>form.id??form.code)]))})}>Eşleşme tablosunu tanımla</button>:
      <div className="table-scroll"><table className="compatibility-table"><thead><tr><th>Kanal / Kılavuz Tipi</th>{forms.map(form=><th key={form.id??form.code}>{form.label}</th>)}</tr></thead><tbody>{flutes.map(flute=>{
        const fluteId=flute.id??flute.code;return <tr key={fluteId}><td>{flute.label}</td>{forms.map(form=>{
          const formId=form.id??form.code;const selected=rules[fluteId]??[];
          return <td key={formId}><input type="checkbox" aria-label={`${flute.label} · ${form.label}`} checked={selected.includes(formId)} onChange={()=>onChange({formCompatibility:{...rules,[fluteId]:selected.includes(formId)?selected.filter(id=>id!==formId):[...selected,formId]}})}/></td>;
        })}</tr>;
      })}</tbody></table></div>}
    <div className="form-note">Kaydettiğiniz değişiklik doğrudan aktif olur ve yeni ürünlerde kullanılır. Mevcut ürünlerin kodları ve adları korunur.</div>
  </>;
}
