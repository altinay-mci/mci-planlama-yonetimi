import {BadRequestException} from '@nestjs/common';
import {stockStage} from './planning-outsourcing.js';
import {sqlText} from './mikro-transfer.model.js';
type Read=(query:string)=>Promise<any[]>;
export function shortageLines(rows:{code:string;required:number;stock:number;reserved:number}[]){return rows.map(r=>({...r,available:Math.max(0,r.stock-r.reserved)})).filter(r=>r.required-r.available>1e-7).map(r=>`${r.code}: gereken ${r.required.toLocaleString('tr-TR')} adet, kullanılabilir ${r.available.toLocaleString('tr-TR')} adet, eksik ${(r.required-r.available).toLocaleString('tr-TR')} adet`)}
export async function checkProductionInputStock(read:Read,code:string,quantity:number,excludeJob='',plannedMaterials?:{code:string;quantity:number}[]){
 const product=(await read(`SELECT sto_kod,sto_isim,sto_cins FROM dbo.STOKLAR WHERE sto_iptal=0 AND sto_kod=${sqlText(code)}`))[0];
 if(!product)throw new BadRequestException('Stok kartı bulunamadı: '+code);
 const parentStage=stockStage(product);const requiredStage=parentStage==='finished'?'semi':parentStage==='semi'?'blank':null;
 if(!requiredStage)return [];
 const label=requiredStage==='semi'?'Yarı mamul':'Blank';
 const materials=plannedMaterials??(await read(`SELECT r.rec_tuketim_kod code,SUM(r.rec_tuketim_miktar/NULLIF(r.rec_anamiktar,0))*${quantity} quantity FROM dbo.URUN_RECETELERI r WHERE r.rec_iptal=0 AND r.rec_anakod=${sqlText(code)} AND r.rec_cinsi=0 AND r.rec_anatipi=0 AND r.rec_tanimkod=N'' AND r.rec_uretim_tuketim=0 GROUP BY r.rec_tuketim_kod`));
 const result:{code:string;required:number;stock:number;reserved:number}[]=[];
 for(const materialCode of [...new Set(materials.map(m=>String(m.code)))]){
 const material=(await read(`SELECT sto_kod,sto_isim,sto_cins FROM dbo.STOKLAR WHERE sto_iptal=0 AND sto_kod=${sqlText(materialCode)}`))[0];if(!material)throw new BadRequestException('Reçete stok kartı bulunamadı: '+materialCode);if(stockStage(material)!==requiredStage)continue;
 const required=materials.filter(m=>m.code===materialCode).reduce((n,m)=>n+Number(m.quantity),0);if(!Number.isFinite(required)||required<=0)throw new BadRequestException(label+' reçete miktarı doğrulanamadı: '+materialCode);
 const balance=(await read(`SELECT COALESCE(SUM(CASE WHEN sth_tip=0 THEN sth_miktar WHEN sth_tip=1 THEN -sth_miktar ELSE 0 END),0) quantity FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins NOT IN (9,15) AND sth_tarih<=GETDATE() AND sth_stok_kod=${sqlText(materialCode)}`))[0];
 const reservations=(await read(`SELECT p.job,p.planned,COALESCE(a.done,0) done FROM (SELECT u.upl_isemri job,SUM(u.upl_miktar) planned FROM dbo.URETIM_MALZEME_PLANLAMA u JOIN dbo.ISEMIRLERI i ON i.is_Kod=u.upl_isemri WHERE u.upl_iptal=0 AND i.is_iptal=0 AND i.is_EmriDurumu IN(0,1) AND u.upl_uretim_tuket=0 AND u.upl_kodu=${sqlText(materialCode)} AND u.upl_isemri<>${sqlText(excludeJob)} GROUP BY u.upl_isemri) p LEFT JOIN (SELECT sth_isemri_gider_kodu job,SUM(sth_miktar) done FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins IN (7,8) AND sth_tip=1 AND sth_tarih<=GETDATE() AND sth_stok_kod=${sqlText(materialCode)} GROUP BY sth_isemri_gider_kodu) a ON a.job=p.job`));
 const stock=Number(balance?.quantity),reserved=reservations.reduce((n,r)=>n+Math.max(0,Number(r.planned)-Number(r.done)),0);if(!Number.isFinite(stock)||!Number.isFinite(reserved))throw new BadRequestException(label+' stok miktarı doğrulanamadı.');result.push({code:materialCode,required,stock,reserved});
 }
 const shortages=shortageLines(result);if(shortages.length)throw new BadRequestException(label+' stoku yetersiz. İş emri oluşturulamaz. '+shortages.join(' · '));return result;
}
