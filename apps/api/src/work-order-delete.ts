import {BadRequestException} from '@nestjs/common';
type Read=(sql:string,params?:Record<string,any>)=>Promise<any[]>;
const fail=(message:string):never=>{throw new BadRequestException(message)};
export function validateJobDeletion(s:any){
 const h=s.header;
 if(!h||![0,1].includes(Number(h.is_EmriDurumu))||h.is_kilitli||h.is_hidden)fail('Yalnız kilitsiz, planlanan veya aktif iş emri silinebilir.');
 if(s.movements.length||s.receipts.length||s.children.length)fail('Bağlı stok/üretim hareketi veya alt iş emri var. İş emri silinemez.');
 if((s.materialStatus??[]).some((r:any)=>r.ish_kilitli||Object.entries(r).some(([k,v])=>/^ish_(sevk_|iade_|tuket_|uret_|uretiade_|GenelUretimMaliyeti_|DirektIscilikMaliyeti_)/i.test(k)&&Number(v)!==0)))fail('Malzeme durumunda gerçekleşmiş miktar/maliyet var. İş emri düzenlenemez veya silinemez.');
 if(s.materials.some((m:any)=>m.upl_kilitli||Number(m.upl_rezerveden_teslim_edilen)!==0||Number(m.upl_rezervasyon_miktari)!==0))fail('Malzeme planında kilit, rezervasyon veya teslim var. İş emri silinemez.');
 if(s.routes.some((r:any)=>r.RtP_kilitli||r.Rtp_Kilitli_fl||r.RtP_Basladi_fl||r.RtP_Setup_Bitti_fl||r.RtP_Bitti_fl||r.RtP_Kapandi_fl||['RtP_TamamlananMiktar','RtP_TamamlananSure','RtP_TamamlananSetupSuresi','RtP_BozukMiktar','RtP_TuketilenEnerji1','RtP_TuketilenEnerji2'].some(k=>Number(r[k])!==0)))fail('Operasyon başlamış veya işlem görmüş. İş emri silinemez.');
 if(s.matches.some((m:any)=>Number(m.se_teslim_miktar)!==0))fail('İş emrinin teslim edilmiş eşlemesi var.');
 if(s.request){
  const outputs=s.materials.filter((m:any)=>Number(m.upl_uretim_tuket)===1);
  if(outputs.length!==1||s.matches.length!==1||Number(s.matches[0].se_Talep_TabloId)!==5||Number(s.matches[0].se_Temin_TabloId)!==3||String(s.matches[0].se_Talep_uid).toLowerCase()!==String(s.request.utl_Guid).toLowerCase()||String(s.matches[0].se_Temin_uid).toLowerCase()!==String(outputs[0].upl_Guid).toLowerCase()||Number(s.matches[0].se_eslesen_miktar)!==Number(outputs[0].upl_miktar)||(!(s.purge&&h.is_iptal&&Number(s.request.utl_planlanan_miktar)===0)&&Number(s.request.utl_planlanan_miktar)<Number(outputs[0].upl_miktar))||s.request.utl_iptal||s.request.utl_kilitli||s.request.utl_kapat_fl)fail('Talep ve iş emri bağlantısı doğrulanamadı. Silme uygulanmadı.');
 }else if(s.matches.length||Number(h.is_BaglantiTipi)!==0)fail('İş emrinde başka bir belge bağlantısı var. Önce Mikro üzerinden kontrol edin.');
 return s;
}
export async function jobDeletionSource(read:Read,job:string,includeCancelled=false){
 const headers=await read('SELECT * FROM dbo.ISEMIRLERI WHERE is_Kod=@job'+(includeCancelled?'':' AND is_iptal=0'),{job});
 if(headers.length!==1)fail('İş emri bulunamadı veya silinmiş.');const header=headers[0];
 // Include all custom data in the preview fingerprint and pre-delete backup.
 // Confirmation runs in a serializable transaction; hold the Record_uid range until it completes.
 const userTable=await read("SELECT OBJECT_ID(N'dbo.ISEMIRLERI_USER',N'U') id");
 const userTableExists=userTable[0]?.id!=null;
 const userFields=userTableExists?await read('SELECT * FROM dbo.ISEMIRLERI_USER WITH(UPDLOCK,HOLDLOCK) WHERE Record_uid=@id',{id:header.is_Guid}):[];
 const materials=await read('SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=@job'+(includeCancelled?'':' AND upl_iptal=0')+' ORDER BY upl_Guid',{job});
 const routes=await read('SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=@job'+(includeCancelled?'':' AND RtP_iptal=0')+' ORDER BY RtP_Guid',{job});
 const movements=await read('SELECT TOP 1 sth_Guid FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job AND sth_iptal=0',{job});
 const receipts=await read('SELECT TOP 1 OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job AND OpT_iptal=0',{job});
 const children=await read('SELECT TOP 1 is_Guid FROM dbo.ISEMIRLERI WHERE is_BagliOlduguIsemri=@job AND is_iptal=0',{job});
 const matches=await read('SELECT e.* FROM dbo.SIPARIS_ESLEME e WHERE '+(includeCancelled?'':'e.se_iptal=0 AND ')+'(EXISTS(SELECT 1 FROM dbo.URETIM_MALZEME_PLANLAMA m WHERE m.upl_isemri=@job AND (e.se_Temin_uid=m.upl_Guid OR e.se_Talep_uid=m.upl_Guid)) OR e.se_Temin_uid=@id OR e.se_Talep_uid=@id) ORDER BY e.se_Guid',{job,id:header.is_Guid});
 const requests=Number(header.is_BaglantiTipi)===2?await read('SELECT * FROM dbo.URETIM_TALEPLERI WHERE utl_Guid=@id',{id:header.is_Baglanti_uid}):[];
 const materialStatus=await read('SELECT * FROM dbo.ISEMRI_MALZEME_DURUMLARI WHERE ish_isemri=@job ORDER BY ish_Guid',{job});
 if(Number(header.is_BaglantiTipi)===2&&requests.length!==1)fail('Bağlı üretim talebi bulunamadı.');
 if(includeCancelled){
  for(const [table,column] of [['ISEMRI_STOK_TUKETIMLERI','tkt_isemri'],['URETIM_MALIYET_DEVIR','umd_isemrikodu'],['ISEMRI_STATUS_LISTESI','istl_isemrikod'],['BAKIM_SARFIYATLARI','bsrf_isemri']])if((await read(`SELECT TOP 1 1 present FROM dbo.${table} WHERE ${column}=@job`,{job})).length)fail('İş emrinin bağlı kayıtları var: '+table+'. Silme uygulanmadı.');
  if((await read('SELECT TOP 1 sth_Guid FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=@job',{job})).length||(await read('SELECT TOP 1 OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=@job',{job})).length)fail('İptal edilmiş olsa da stok/üretim hareketi bulunan iş emri kaldırılamaz.');
  const r=requests[0];
  if(r){
   const output=materials.filter((m:any)=>Number(m.upl_uretim_tuket)===1);
   if(output.length!==1||Number(r.utl_miktari)!==Number(output[0].upl_miktar))fail('Talep farklı miktarlar veya iş emirleri içeriyor; birlikte silinemez.');
   if((await read('SELECT TOP 1 is_Kod FROM dbo.ISEMIRLERI WHERE is_Baglanti_uid=@id AND is_Kod<>@job',{id:r.utl_Guid,job})).length)fail('Talep başka bir iş emrine de bağlı; silinemez.');
   const siblings=await read('SELECT utl_Guid FROM dbo.URETIM_TALEPLERI WHERE utl_firmano=@firm AND utl_subeno=@branch AND utl_evrak_seri=@series AND utl_evrak_sira=@number',{firm:r.utl_firmano,branch:r.utl_subeno,series:r.utl_evrak_seri,number:r.utl_evrak_sira});
   if(siblings.length!==1)fail('Talep fişi başka ürün satırları içeriyor; birlikte silinemez.');
   const links=await read('SELECT * FROM dbo.SIPARIS_ESLEME WHERE se_Talep_uid=@id OR se_Temin_uid=@id',{id:r.utl_Guid});
   if(links.some((e:any)=>!matches.some((m:any)=>m.se_Guid===e.se_Guid)))fail('Talep fişinin başka belge bağlantısı var.');
  }
 }
 return validateJobDeletion({header,userTableExists,userFields,materials,routes,movements,receipts,children,matches,materialStatus,request:requests[0]??null,purge:includeCancelled});
}

// Called only inside the owning job's deletion transaction, after the full source backup.
export async function deleteJobUserFields(execute:Read,source:{header:{is_Guid:string};userTableExists:boolean}){
 if(!source.userTableExists)return;
 const params={id:source.header.is_Guid};
 await execute('DELETE FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id',params);
 if((await execute('SELECT TOP 1 Record_uid FROM dbo.ISEMIRLERI_USER WHERE Record_uid=@id',params)).length)fail('Kullanıcı tanımlı alan kaydının silinmesi doğrulanamadı; işlem geri alındı.');
}
