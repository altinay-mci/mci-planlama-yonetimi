import {BadRequestException} from '@nestjs/common';
type Read=(q:string,p?:Record<string,any>)=>Promise<any[]>;
// Editing reads history for boundaries; it does not use deletion eligibility.
export async function readJobPlanSource(read:Read,job:string){
 const headers=await read('SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=@job AND is_iptal=0',{job}),header=headers[0];
 if(headers.length!==1||![0,1].includes(Number(header.is_EmriDurumu))||header.is_kilitli||header.is_hidden)throw new BadRequestException('İş emri bulunamadı, kapalı veya kilitli; planı düzenlenemez.');
 const materials=await read('SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job AND upl_iptal=0 ORDER BY upl_Guid',{job});
 const routes=await read('SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job AND RtP_iptal=0 ORDER BY RtP_Guid',{job});
 const movements=await read('SELECT * FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job AND sth_iptal=0 ORDER BY sth_Guid',{job});
 const receipts=await read('SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job AND OpT_iptal=0 ORDER BY OpT_Guid',{job});
 const operationHistory=await read('SELECT OpT_Guid,OpT_RotaPlan_uid,OpT_OperasyonSafhaNo,OpT_OperasyonKodu FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job ORDER BY OpT_Guid',{job});
 const materialStatus=await read('SELECT * FROM dbo.ISEMRI_MALZEME_DURUMLARI WHERE ish_isemri=@job ORDER BY ish_Guid',{job});
 const matches=await read('SELECT e.* FROM dbo.SIPARIS_ESLEME e WHERE e.se_iptal=0 AND EXISTS(SELECT 1 FROM dbo.URETIM_MALZEME_PLANLAMA m WHERE m.upl_isemri=@job AND m.upl_iptal=0 AND (e.se_Temin_uid=m.upl_Guid OR e.se_Talep_uid=m.upl_Guid)) ORDER BY e.se_Guid',{job});
 const requests=Number(header.is_BaglantiTipi)===2?await read('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id AND utl_iptal=0',{id:header.is_Baglanti_uid}):[];
 if(Number(header.is_BaglantiTipi)===2&&requests.length!==1)throw new BadRequestException('Bağlı üretim talebi bulunamadı; planı kontrol edin.');
 const otherJobs=requests.length?await read('SELECT is_Kod FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_iptal=0 AND is_Kod<>@job ORDER BY is_Kod',{id:requests[0].utl_Guid,job}):[];
 return {header,materials,routes,movements,receipts,operationHistory,materialStatus,matches,request:requests[0]??null,requestShared:otherJobs.length>0};
}
