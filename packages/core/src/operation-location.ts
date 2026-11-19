export type OperationLocationDetail={id:string;operationCode:string;label:string;line:number;workCenterType:'center'|'group';workCenterCode:string;priority:number;minQuantity:number;maxQuantity:number};
const key=(s:string)=>String(s??'').trim().toLocaleUpperCase('tr-TR');
const guid=(s:string)=>key(s).replace(/[{}]/g,'');
/** Location policy only. Product setup/run seconds must never be copied from a detail. */
export function resolveOperationLocation(operationCode:string,quantity:number,details:OperationLocationDetail[],selectedId?:string):{detail?:OperationLocationDetail;issue?:string}{
 const rows=details.filter(d=>key(d.operationCode)===key(operationCode));
 if(!rows.length)return {issue:operationCode+': Operasyon detayında iş merkezi veya grup tanımlı değil.'};
 if(rows.some(d=>!['center','group'].includes(d.workCenterType)||!d.workCenterCode.trim()||!Number.isInteger(d.line)||d.line<0||![d.priority,d.minQuantity,d.maxQuantity].every(n=>Number.isFinite(n)&&n>=0)||(d.maxQuantity>0&&d.maxQuantity<d.minQuantity)))return {issue:operationCode+': Operasyon detayının üretim yeri, miktar aralığı veya önceliği geçersiz.'};
 if(!Number.isFinite(quantity)||quantity<=0)return {issue:'Üretim miktarı pozitif olmalı.'};
 const eligible=rows.filter(d=>quantity>=d.minQuantity&&(d.maxQuantity===0||quantity<=d.maxQuantity));
 if(selectedId){const detail=eligible.find(d=>guid(d.id)===guid(selectedId));return detail?{detail}:{issue:operationCode+': Seçilen operasyon detayı bulunamadı veya bu miktar için uygun değil.'};}
 if(!eligible.length)return {issue:operationCode+': Bu miktar için uygun operasyon detayı yok.'};
 const priority=Math.min(...eligible.map(d=>d.priority)),preferred=eligible.filter(d=>d.priority===priority).sort((a,b)=>a.line-b.line||a.id.localeCompare(b.id));
 const places=new Set(preferred.map(d=>d.workCenterType+'\0'+key(d.workCenterCode)));
 if(places.size!==1)return {issue:operationCode+': Aynı öncelikte farklı üretim yerleri var; operasyon detayını seçin.'};
 return {detail:preferred[0]};
}
