import {ConflictException} from '@nestjs/common';
import type {RequestInput} from './production-requests.service.js';
const sql=(v:string)=>"N'"+v.replace(/'/g,"''")+"'";
export async function verifiedProductionRequest(c:{read:(query:string)=>Promise<any[]>},ticket:{id:string;input:RequestInput}){
 const i=ticket.input,reference='MC'+ticket.id.replaceAll('-','').slice(0,18);
 const rows=await c.read(`SELECT utl_Guid id,utl_evrak_seri series,utl_evrak_sira number,utl_Stok_kodu code,utl_miktari quantity,utl_aciklama note,utl_depo_no depot,CONVERT(varchar(10),utl_tarihi,23) date,CONVERT(varchar(10),utl_teslim_tarihi,23) due FROM dbo.URETIM_TALEPLERI WHERE utl_iptal=0 AND utl_belge_no=${sql(reference)}`);
 if(rows.length!==1)throw new ConflictException('Talep fişi tekil olarak doğrulanamadı. Yeni talep gönderilmedi.');
 const r=rows[0];
 if(!r.id||r.series!=='MCI'||!(Number(r.number)>0)||r.code!==i.code||Number(r.quantity)!==i.quantity||String(r.note??'')!==String(i.planningNote??'')||r.date!==i.date||r.due!==i.due)throw new ConflictException('Talep fişinin ürün, miktar, tarih veya not alanları uyuşmuyor. Yeni talep gönderilmedi.');
 const actual=Number(r.depot);
 if(!Number.isInteger(actual)||actual<0)throw new ConflictException('Talep deposu doğrulanamadı.');
 if(actual!==i.depot){
  if(i.depot!==0)throw new ConflictException('Talep deposu seçilen depoyla uyuşmuyor. Yeni talep gönderilmedi.');
  const depots=await c.read(`SELECT dep_no,dep_adi FROM dbo.DEPOLAR WHERE dep_iptal=0 AND dep_no=${actual}`);
  if(depots.length!==1||Number(depots[0].dep_no)!==actual)throw new ConflictException('Mikro’nun Genel depo için belirlediği depo doğrulanamadı.');
  return {...r,depotResolution:{requested:0,actual,name:depots[0].dep_adi},message:`Üretim talep fişi doğrulandı: ${r.series} ${r.number}`};
 }
 return {...r,message:`Üretim talep fişi doğrulandı: ${r.series} ${r.number}`};
}
