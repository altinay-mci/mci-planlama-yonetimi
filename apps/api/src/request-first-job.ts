import {BadRequestException} from '@nestjs/common';

const zero='00000000-0000-0000-0000-000000000000';
// Explicit Mikro record layouts: never inherit another job's accounting, quantities or completion state.
function record(prefix:string,file:number,strings:string[],numbers:string[],bits:string[],dates:string[]){
 const row:Record<string,any>={};
 for(const field of ['Guid'])row[prefix+field]=zero;
 for(const field of ['DBCno','SpecRECno','checksum','create_user','lastup_user','MainProgramNo','ExternalProgramType','Hash',...numbers])row[prefix+field]=0;
 for(const field of ['special1','special2','special3','VersionNo','MenuNo','MikroSpecial1','MikroSpecial2','MikroSpecial3','ExternalProgramId',...strings])row[prefix+field]='';
 for(const field of ['iptal','hidden','kilitli','degisti',...bits])row[prefix+field]=false;
 for(const field of ['create_date','lastup_date',...dates])row[prefix+field]=new Date('1899-12-30T00:00:00Z');
 row[prefix+'Hash']='0';row[prefix+'fileid']=file;return row;
}
export const accountingFields:Record<string,[string,string]>={
 is_StokBirikMuhKod:['ismuh_StokBirikMuhKod','fmu_dfstokbirikimmuhkodu'],
 is_HizmetBirikMuhKod:['ismuh_HizmetBirikMuhKod','fmu_dfhizmetbirikimmuhkodu'],
 is_StokYansitMuhKod:['ismuh_StokYansitMuhKod','fmu_dfstokyansitmamuhkodu'],
 is_HizmetYansitMuhKo:['ismuh_HizmetYansitMuhKo','fmu_dfhizmetyansitmamuhkodu'],
 is_yarimamul_birikim_muhkodu:['ismuh_yarimamulbirikimmuhko','fmu_dfyarimamulbirikimmuhkodu'],
 is_yarimamul_yansitma_muhkodu:['ismuh_yarimamulyansitmamuhko','fmu_dfyarimamulyansitmamuhkodu'],
 is_MakineMalYanMuhKo:['ismuh_MakineMalYanMuhKo','fmu_dfmakinemaliyetyansitmamuhkodu'],
 is_ElemanMalYanMuhKo:['ismuh_ElemanMalYanMuhKo','fmu_dfelemanmaliyetyansitmamuhkodu'],
 is_YariMamulMuhKod:['ismuh_YariMamulMuhKod','fmu_dfyarimamulmuhkodu']
};
for(let i=1;i<=5;i++){
 accountingFields['is_GenMalYanMuhKod_'+i]=['ismuh_GenMalYanMuhKod_'+i,'fmu_dfdirektiscilikyansitmamuhkodu'+i];
 accountingFields['is_GenUrtMalYanMuhKod_'+i]=['ismuh_GenUrtMalYanMuhKod_'+i,'fmu_dfgeneluretimyansitmamuhkodu'+i];
}
export function firstJobRecords(product:any,request:any,group:any,parameters:any){
 const groupCode=String(product.uru_Muhgrup_kodu??'').trim();
 if(groupCode&&(!group||group.ismuh_kod!==groupCode))throw new BadRequestException('Ürünün iş emri muhasebe grubu bulunamadı: '+groupCode);
 if(!groupCode&&!parameters)throw new BadRequestException('Talebin firma ve yılı için üretim muhasebe parametreleri bulunamadı.');
 const header=record('is_',60,['Kod','Ismi','Muhgrup_kodu','SiparisNo_Seri','SipSafha','BagliOlduguIsemri','SorumlulukMerkezi','ProjeKodu','Aciklama','TipKodu','StatuKodu'],['firmano','subeno','IsemriTipi','SiparisNo_Sira','SipSatirno','SipBatchId','EmriDurumu','BaglantiTipi','OnaylayanKulNo','Onceligi'],['Fason_Fl','Onayli_fl'],['BaslangicTarihi','KapanisTarihi','Emri_AktiflesmeTarihi','Emri_PlanBaslamaTarihi','Emri_PlanBitisTarihi','KaynakPlanlamaTerminTarihi']);
 header.is_SpecRecNo=header.is_SpecRECno;delete header.is_SpecRECno;
 header.is_Baglanti_uid=zero;header.is_Onceligi=1;header.is_Muhgrup_kodu=groupCode;
 for(const [target,[g,p]] of Object.entries(accountingFields)){
  const value=groupCode?group[g]:parameters[p];
  if(typeof value!=='string')throw new BadRequestException('Muhasebe alanı okunamadı: '+(groupCode?g:p));
  header[target]=value;
 }
 const material=record('upl_',59,['isemri','kodu','fasoncukod','aciklama','urstokkod','parti_kod','recete_tanim_kodu'],['satirno','uretim_tuket','miktar','depno','uret_miktar','lotno','sarfturu','sarfmiktari','safhano','PlanlamaTipi','nereden','hesap_tipi','rezervasyon_miktari','rezerveden_teslim_edilen','recete_cinsi'],[],['har_tarih','gecerlilik_tarihi']);
 const plan=emptyJobRoutePlan();
 const match=record('se_',57,['aciklama'],['Talep_TabloId','Temin_TabloId','eslesen_miktar','teslim_miktar','kayit_tipi'],[],[]);
 Object.assign(match,{se_Talep_TabloId:5,se_Temin_TabloId:3,se_Talep_uid:zero,se_Temin_uid:zero});
 return {header,material,plan,match};
}

export function emptyJobRoutePlan(){
 const plan=record('RtP_',140,['IsEmriKodu','UrunKodu','OperasyonKodu','PlanlananIsMerkezi','Aciklama'],['SatirNo','OperasyonSafhaNo','PlanlananSure','TamamlananSure','PlanlananMiktar','TamamlananMiktar','OperasyonDetayPtr','BozukMiktar','SonrakiSafhaNo','PlanlananSetupSuresi','TamamlananSetupSuresi','PlanlananEnerji1','TuketilenEnerji1','PlanlananEnerji2','TuketilenEnerji2'],['Kapandi_fl','Basladi_fl','Setup_Bitti_fl','Bitti_fl'],[]);
 plan.RtP_SpecRECNo=plan.RtP_SpecRECno;delete plan.RtP_SpecRECno;plan.RtP_CheckSum=plan.RtP_checksum;delete plan.RtP_checksum;
 Object.assign(plan,{Rtp_PlanlananBaslamaTarihi:new Date('1899-12-30T00:00:00Z'),Rtp_PlanlananBitisTarihi:new Date('1899-12-30T00:00:00Z'),Rtp_CikisPartiMiktari:0,Rtp_CalisanSayisi:0,Rtp_PlanlananKalipKodu:'',Rtp_PlanlananHazirlikElemanIhtiyaci:0,Rtp_PlanlananOperasyonElemanIhtiyaci:0,Rtp_Kilitli_fl:false,Rtp_Is_Zamani_Belirli_fl:false});
 return plan;
}
