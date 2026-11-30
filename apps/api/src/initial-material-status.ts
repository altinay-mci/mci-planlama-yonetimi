import {BadRequestException} from '@nestjs/common';
const zero='00000000-0000-0000-0000-000000000000';
const normalized=(value:string)=>value.toLocaleUpperCase('tr-TR');
export function materialStatusKey(row:any){return JSON.stringify([Number(row.ish_stok_hizm_gider),normalized(String(row.ish_stokhizm_gid_kod)),normalized(String(row.ish_isemri)),normalized(String(row.ish_fasoncu))]);}

function emptyStatus(job:string,code:string,subcontractor:string):Record<string,any>{
 const row:Record<string,any>={ish_Guid:zero,ish_DBCno:0,ish_SpecRecNo:0,ish_iptal:false,ish_fileid:1013,ish_hidden:false,ish_kilitli:false,ish_degisti:false,ish_checksum:0,ish_create_user:0,ish_create_date:new Date('1899-12-30T00:00:00Z'),ish_lastup_user:0,ish_lastup_date:new Date('1899-12-30T00:00:00Z'),ish_ozelkod1:'',ish_ozelkod2:'',ish_ozelkod3:'',ish_MainProgramNo:0,ish_VersionNo:'',ish_MenuNo:'',ish_MikroSpecial1:'',ish_MikroSpecial2:'',ish_MikroSpecial3:'',ish_ExternalProgramType:0,ish_ExternalProgramId:'',ish_Hash:'0',ish_stok_hizm_gider:0,ish_stokhizm_gid_kod:code,ish_isemri:job,ish_fasoncu:subcontractor,ish_plan_sevkmiktar:0,ish_planuretim:0};
 for(const prefix of ['sevk','iade','tuket','uret']){row['ish_'+prefix+'_miktar']=0;for(let n=0;n<3;n++)row['ish_'+prefix+'_deger'+n]=0;}
 row.ish_uretiade_miktar=0;for(let n=0;n<3;n++)row['ish_uretiade_deg'+n]=0;
 for(const prefix of ['GenelUretimMaliyeti','DirektIscilikMaliyeti'])for(const currency of ['Ana','Alt','Orj'])row['ish_'+prefix+'_'+currency]=0;
 return row;
}

// One row per Mikro unique key, including repeated materials at different phases/depots.
// Existing summaries, quantities, returns and costs are never used as templates.
export function initialMaterialStatuses(materials:any[],job:string){
 if(!job||job.length>25||!materials.length)throw new BadRequestException('Malzeme durum kaydı için iş emri ve malzeme planı gerekli.');
 const groups=new Map<string,Record<string,any>>();
 for(const material of materials){
  const code=String(material.upl_kodu??'').trim(),subcontractor=String(material.upl_fasoncukod??'').trim(),quantity=Number(material.upl_miktar),direction=Number(material.upl_uretim_tuket);
  if(!code||code.length>50||subcontractor.length>50||String(material.upl_isemri)!==job||!Number.isFinite(quantity)||quantity<=0||![0,1].includes(direction)||[material.upl_PlanlamaTipi,material.upl_hesap_tipi,material.upl_sarfturu].some(v=>Number(v)!==0))throw new BadRequestException('Malzeme durum başlangıcı için standart stok planı ve pozitif miktar gerekli.');
  const template=emptyStatus(job,code,subcontractor),key=materialStatusKey(template),row=groups.get(key)??template,field=direction===1?'ish_planuretim':'ish_plan_sevkmiktar';
  row[field]+=quantity;if(!Number.isFinite(row[field]))throw new BadRequestException('Malzeme durum plan miktarı sınırı aşıldı.');groups.set(key,row);
 }
 return [...groups.values()];
}

export function initialMaterialStatusesMatch(materials:any[],job:string,stored:any[]){
 const expected=initialMaterialStatuses(materials,job),actual=new Map(stored.map(row=>[materialStatusKey(row),row]));
 return expected.length===stored.length&&actual.size===stored.length&&expected.every(row=>{const current=actual.get(materialStatusKey(row));return current&&!current.ish_iptal&&['ish_planuretim','ish_plan_sevkmiktar'].every(key=>Number.isFinite(Number(current[key]))&&Math.abs(Number(current[key])-row[key])<1e-7);});
}
