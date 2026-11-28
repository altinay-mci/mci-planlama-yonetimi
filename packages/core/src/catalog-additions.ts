import type {CodeOption,ProductKind,SchemeConfig} from './index.js';
export function catalogTapNames(config:SchemeConfig,kind:ProductKind,features:Record<string,string>){
 if(kind!=='standard')return null;
 const prefix=config.components.find(c=>c.key==='mainGroup')?.fixed;
 if(prefix==='182')return {tr:'El Kılavuzu Seti',en:'Hand Tap Set'};
 if(prefix==='183')return {tr:'Helicoil Makine Kılavuzu',en:'Helicoil Machine Taps'};
 if(prefix==='184')return {tr:'Uzun Sap Makine Kılavuzu',en:'Long Shank Machine Taps'};
 const series=config.components.find(c=>c.key==='series');
 const option=series?.options?.find(o=>(o.id??o.code)===features.series);
 return option?.tapTypeTr&&option.tapTypeEn?{tr:option.tapTypeTr,en:option.tapTypeEn}:null;
}
// Additive changes only: preserve old codes, labels, order, and custom scheme rules.
export function addStiCatalogOptions(source:SchemeConfig):SchemeConfig{
 const config=structuredClone(source);
 if(config.sourceOnly||!['M','MF','UNC','UNF'].includes(config.threadSystem))return config;
 const add=(key:string,option:CodeOption)=>{
  const component=config.components.find(c=>c.key===key);
  if(!component?.options||component.fixed!==undefined)throw new Error(config.name+': '+key+' seçenek listesi bulunamadı.');
  const existing=component.options.find(o=>(o.id??o.code)===(option.id??option.code)||o.code===option.code);
  if(existing){if(existing.code!==option.code||existing.label!==option.label)throw new Error(config.name+': '+option.code+' kodu başka bir tanımda kullanılıyor.');Object.assign(existing,option);}
  else component.options.push(option);
 };
 if(config.threadSystem==='M')add('series',{id:'8',code:'8',label:'STI Serisi',en:'STI Series',tapTypeTr:'Helicoil Makine Kılavuzu',tapTypeEn:'Helicoil Machine Taps'});
 add('tolerance',{id:'40',code:'40',label:'6H Mod',en:'6H Mod'});
 add('blank',{id:'5',code:'5',label:'DIN 8140',en:'DIN 8140'});
 return config;
}
