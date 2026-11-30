
import {catalogTapNames} from '@mci/core';
// Verified in Mikro mye_UserDataScheme (TableID=13), Uretici_Tipi.LookUpString.
export const purchasedManufacturerFields=(product:any):Record<string,string>=>product.procurementType==='purchased'?{Uretici_Tipi:'İthal Ürün'}:{};
export function mikroUserFields(product:any,config:any,coolingOptions:any[],productFamily:string){
 if(product.kind==='special')return purchasedManufacturerFields(product);
 const option=(key:string)=>{const c=config.components.find((c:any)=>c.key===key);return {code:c?.fixed??c?.options?.find((o:any)=>(o.id??o.code)===product.features[key])?.code??'',label:c?.options?.find((o:any)=>(o.id??o.code)===product.features[key])?.label??c?.fixed??''}};
 const flute=option('flute'),coating=option('coating'),left=product.features.direction==='LEFT',former=['7','8'].includes(flute.code),cooling=coolingOptions.find((o:any)=>o.code===(product.features.cooling??'EXTERNAL'));if(!cooling)throw new Error('Geçersiz soğutma tipi');
 const fields:Record<string,string>={Katalog_serisi:option('series').label,Kaplama:coating.code==='0'?'Kaplamasız':coating.label,Delik_Tipi:flute.code==='4'?'Kör Delik':flute.code==='6'?'Açık Delik':'Açık-Kör Delik',Kilavuz_Tipi:flute.code==='8'?'Yağ Kanallı Ovalama Kılavuzu':former?'Ovalama Kılavuz':'Makine Kılavuzu',Urun_Grubu:'Kılavuz',Kesme_Yonu:left?'Sol Yön':'Sağ Yön',Sogutma:cooling.label,Katalog_Tipi_Kodlama:option('series').code,Kanal_Kodu:flute.code,Dis_Kodu:option('thread').code,Kaplama_Kodu:coating.code,Form:option('form').label.replace(/^Form\s+/i,''),Blank_Tipi:option('blank').label,Tolerans:option('tolerance').label,Dis_Tipi:config.threadSystem,Product_Family:productFamily,Product_Name:product.nameEn,Coating:coating.code==='0'?'Bright Finish':coating.label,Hole_Type:flute.code==='4'?'Blind':flute.code==='6'?'Through':'Through-blind',Tap_Type:flute.code==='8'?'Fluteless Taps with Oil Groove':former?'Fluteless Taps':'Machine Taps',Product_Group:'Tap',Cutting_Direction:left?'Left-Hand':'Right-Hand',Cooling:cooling.en,Tool_Type:flute.label};
 const catalogNames=catalogTapNames(config,product.kind,product.features);if(catalogNames){fields.Kilavuz_Tipi=catalogNames.tr;fields.Tap_Type=catalogNames.en;}
 if(product.kind==='standard')Object.assign(fields,{Kisa_Article_Kodu:product.articleCode??'',Musteri_Grup_Kodu:product.shortCode??'',Cap_Kodu:product.diameterCode??'',Urun_Ana_Grup_Kodu:option('mainGroup').code});
 const measurements={L1:'Tam_Uzunluk_L1',L2:'Dis_Boyu_L2',L3:'Kullanilabilir_Uzunluk_L3',P:'Dis_Adimi_P',DK:'On_Delik_Capi_DK',D2:'Saft_Capi_D2',SW:'Kare_Genisligi_SW'};
 for(const [key,column]of Object.entries(measurements))if(product.technical?.[key]!==undefined&&product.technical[key]!==null)fields[column]=String(product.technical[key]).replace('.',',');
 if(product.manufacturerCode?.trim())fields.Uretici_Kodu=product.manufacturerCode;
 return {...Object.fromEntries(Object.entries(fields).filter(([,value])=>value!==''&&value!==undefined&&value!==null)),...purchasedManufacturerFields(product)};
}
