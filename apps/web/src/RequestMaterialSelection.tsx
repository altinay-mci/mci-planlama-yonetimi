export type MaterialOptions={revision:string;groups:{recipeId:string;line:number;options:{option:number;code:string;name:string;perUnit:number;unitName:string;valid:boolean}[]}[]};
const number=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:6});
export default function RequestMaterialSelection({data,choices,onChange,quantity,disabled}:{data:MaterialOptions;choices:Record<string,number>;onChange:(id:string,option:number)=>void;quantity:number;disabled:boolean}){
 if(!data.groups.length)return null;
 return <section className="activation-note-panel"><h3>İş emrinde kullanılacak hammadde</h3><p>Her reçete satırı için ana veya alternatif hammaddeyi seçin. Seçim yalnız bu iş emrine uygulanır.</p>{data.groups.map(g=>{
  const selected=g.options.find(o=>o.option===choices[g.recipeId]);
  const kg=selected&&/^(KG|KİLOGRAM|KILOGRAM)$/i.test(selected.unitName.trim());
  return <div key={g.recipeId} style={{marginTop:12}}><label>Reçete satırı {g.line}<select style={{display:'block',width:'100%',marginTop:6,padding:10}} value={choices[g.recipeId]??''} disabled={disabled} onChange={e=>onChange(g.recipeId,Number(e.target.value))}><option value="" disabled>Hammadde seçin</option>{g.options.map(o=><option key={o.option} value={o.option} disabled={!o.valid}>{o.option===0?'Ana':'Alternatif'} · {o.code} · {o.name}{!o.valid?' · Gramaj/birim veya stok kartı kontrol edilmeli':''}</option>)}</select></label>{selected&&<p><b>1 adet için: {number(selected.perUnit*(kg?1000:1))} {kg?'g':selected.unitName}</b>{Number.isFinite(quantity)&&quantity>0&&<> · {number(quantity)} adet için toplam: <b>{number(selected.perUnit*quantity*(kg?1000:1))} {kg?'g':selected.unitName}</b>{kg&&<> ({number(selected.perUnit*quantity)} kg)</>}</>}</p>}</div>;
 })}</section>;
}
