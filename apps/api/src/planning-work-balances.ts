// Both internal production (7) and subcontract production (8) realize a work order.
export const productionActualSql='SELECT sth_isemri_gider_kodu job,sth_stok_kod code,sth_tip type,SUM(sth_miktar) quantity FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins IN (7,8) AND sth_tarih<=GETDATE() AND sth_tip IN (0,1) GROUP BY sth_isemri_gider_kodu,sth_stok_kod,sth_tip';
export function remainingWorkRows(work:any[],actual:any[]){
 const amounts=new Map<string,number>();for(const a of actual){const key=JSON.stringify([a.job,a.code,Number(a.type)]);amounts.set(key,(amounts.get(key)??0)+Number(a.quantity));}
 return work.map(w=>({...w,remaining:Math.max(0,Number(w.planned)-(amounts.get(JSON.stringify([w.upl_isemri,w.upl_kodu,Number(w.upl_uretim_tuket)===1?0:1]))??0))}));
}
