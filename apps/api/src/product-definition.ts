export type ProductionStage='blank'|'semi'|'finished';
export const productDefinitionOptions={
 productType:['Stoklanan Yarı Ürün veya Ürün','Stoklanmayan Ara Ürün','Sabit Maliyetli Yan Ürün','Ana Ürüne Bağlı Değişken Maliyetli Yan Ürün'],
 productionMode:['Sipariş bazında üretim','Stoğa üretim','Planlamada sorulacak'],
 outsourcing:['İçerde üretiliyor','Fasonda üretim','Planlamada sorulacak']
};
export function productDefinition(stage:ProductionStage,code:string,name:string,stored?:{productionMode?:number;productType?:number;outsourcing?:number;revision?:number}){
 const productionMode=stored?.productionMode??{blank:1,semi:2,finished:0}[stage],productType=stored?.productType??0,outsourcing=stored?.outsourcing??0;
 const depot=stage==='finished'?6:5;
 return {stage,code,name,revision:stored?.revision??0,options:productDefinitionOptions,productType:productDefinitionOptions.productType[productType],productionMode:productDefinitionOptions.productionMode[productionMode],outsourcing:productDefinitionOptions.outsourcing[outsourcing],depot,mikroFields:{uru_stok_kod:code,uru_tip:productType,uru_uretimsekli:productionMode,uru_fasonsekli:outsourcing,uru_ongorulendepo:depot}};
}
