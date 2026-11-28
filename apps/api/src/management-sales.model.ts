export type SalesFact={id:string;date:string;code:string;name:string;shortCode:string;customerCode:string;customer:string;country:string;city:string;mainGroup:string;subGroup:string;series:string;kind:string;sourcing:string;currency:string;currencyLabel:string;unit:string;quantity:number;returned:boolean;amount:number};
export type SalesFilters={from?:string;to?:string;country?:string;city?:string;series?:string;kind?:string;sourcing?:string;mainGroup?:string;subGroup?:string;currency?:string;unit?:string;view?:string;q?:string;page?:number;limit?:number};
export const salesRefreshMs=15*60*1000;
export const unspecified='Belirtilmemiş';
const tr=(a:string,b:string)=>a.localeCompare(b,'tr',{numeric:true});
export function validateFacts(rows:SalesFact[]){
 if(!Array.isArray(rows)||rows.length>250000)throw Error('Satış verisi hacmi uygun değil.');
 const ids=new Set<string>();for(const r of rows){if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!r.code||!r.currency||!r.unit||typeof r.returned!=='boolean'||![r.quantity,r.amount].every(n=>Number.isFinite(n)&&n>=0)||!Number.isSafeInteger(Math.round(r.amount*10000)))throw Error('Satış satırı doğrulanamadı; önceki veri korunuyor.');ids.add(r.id)}
}
// Sum monetary values in 1/10,000 currency units, without mixing currencies.
export function salesTotals(rows:SalesFact[]){let sales=0,returns=0,sold=0,returned=0;
 for(const r of rows){const a=Math.round(r.amount*10000);if(r.returned){returns+=a;returned+=r.quantity}else{sales+=a;sold+=r.quantity}if(![sales,returns].every(Number.isSafeInteger))throw Error('Satış toplamı güvenli hesaplama sınırını aştı.')}
 const units=[...new Set(rows.map(r=>r.unit))],known=units.length<=1&&!units.includes(unspecified);return {gross:sales/10000,returns:returns/10000,net:(sales-returns)/10000,sold:known?sold:null,returned:known?returned:null,quantity:known?sold-returned:null,unit:known&&units.length===1?units[0]:null,records:rows.length};
}
export function salesReport(rows:SalesFact[],f:SalesFilters={}){
 const values=(key:keyof SalesFact,list=rows)=>[...new Set(list.map(r=>String(r[key])))].sort(tr);
 const currencies=values('currency').map(code=>({code,label:rows.find(r=>r.currency===code)!.currencyLabel}));
 const currency=f.currency||currencies.find(c=>c.code==='0')?.code||currencies[0]?.code||null;
 const query=f.q?.trim().toLocaleLowerCase('tr-TR');
 const matches=rows.filter(r=>r.currency===currency&&(!f.from||r.date>=f.from)&&(!f.to||r.date<=f.to)&&(['country','city','series','kind','sourcing','mainGroup','subGroup','unit'] as const).every(k=>!f[k]||r[k]===f[k])&&(!query||[r.customer,r.customerCode,r.name,r.code,r.shortCode].join(' ').toLocaleLowerCase('tr-TR').includes(query)));
 const totals=salesTotals(matches);
 const grouped=(key:keyof SalesFact)=>{const map=new Map<string,SalesFact[]>();for(const r of matches){const label=key==='subGroup'&&f.view==='groups'?r.mainGroup+' / '+r.subGroup:String(r[key]);if(!map.has(label))map.set(label,[]);map.get(label)!.push(r)}return [...map].map(([label,list])=>({label,...salesTotals(list)})).sort((a,b)=>b.net-a.net||tr(a.label,b.label))};
 const span=f.from&&f.to?(Date.parse(f.to)-Date.parse(f.from))/86400000:366,byMonth=span>75;
 const series=new Map<string,SalesFact[]>();for(const r of matches){const k=r.date.slice(0,byMonth?7:10);if(!series.has(k))series.set(k,[]);series.get(k)!.push(r)}
 const trend=[...series].sort(([a],[b])=>a.localeCompare(b)).map(([date,list])=>({date,...salesTotals(list)}));
 const view=f.view??'sales',groupKey=({country:'country',city:'city',series:'series',kind:'kind',sourcing:'sourcing',groups:'subGroup',product:'code'} as Record<string,keyof SalesFact>)[view];
 const table=groupKey?grouped(groupKey).map(g=>({...g,...(groupKey==='code'?{name:matches.find(r=>r.code===g.label)?.name,shortCode:matches.find(r=>r.code===g.label)?.shortCode}:{})})):undefined;
 const limit=f.limit??50,page=Math.max(1,Math.min(f.page??1,Math.max(1,Math.ceil(matches.length/limit))));
 return {filters:{...f,currency},currencies,options:{country:values('country'),city:values('city',rows.filter(r=>!f.country||r.country===f.country)),series:values('series'),kind:values('kind'),sourcing:values('sourcing'),mainGroup:values('mainGroup'),subGroup:values('subGroup',rows.filter(r=>!f.mainGroup||r.mainGroup===f.mainGroup)),unit:values('unit')},totals,trend,trendPeriod:byMonth?'month':'day',countries:grouped('country'),cities:grouped('city'),table,pagination:{page,limit,total:matches.length,pages:Math.max(1,Math.ceil(matches.length/limit))},rows:groupKey?[]:[...matches].sort((a,b)=>b.date.localeCompare(a.date)||tr(a.customer,b.customer)||a.id.localeCompare(b.id)).slice((page-1)*limit,page*limit),warnings:[...(matches.some(r=>r.city===unspecified||r.country===unspecified)?['Bazı satışların bağlı cari adresinde şehir veya ülke belirtilmemiş.']:[]),...(matches.some(r=>r.sourcing===unspecified||r.kind===unspecified)?['Bazı ürünlerin standart/özel veya tedarik şekli uygulamada belirtilmemiş.']:[]),...(totals.quantity===null?['Farklı veya belirtilmemiş miktar birimleri toplanmadı; miktar analizi için kayıtlı bir birim seçin.']:[])]};
}
