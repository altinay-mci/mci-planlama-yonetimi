import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const requireApi=createRequire(resolve('apps/api/package.json'));
const {seeds,resolveCandidate,validateConfig}=requireApi('@mci/core');
const systems={'3':'UNJF','4':'BSP','5':'UNC','6':'UNF','7':'M','8':'MF'};
const hash=value=>createHash('sha256').update(value).digest('hex');
const num=value=>value===null||value===''?null:Number(String(value).replace(',','.'));

export function buildPdmPlan(document){
  const configs=Object.fromEntries(seeds.map(c=>{const config=structuredClone(c);delete config.formCompatibility;config.sourceOnly=true;config.name=`PDM · ${c.threadSystem} (kaynak)`;return [c.threadSystem,config]}));
  const records=document.sheets.flatMap(sheet=>sheet.records.map(row=>({...row,sheet:sheet.name})));
  if(new Set(records.map(r=>r.values[0])).size!==records.length)throw new Error('Kaynakta tekrarlanan üretim kodu var; otomatik üzerine yazılmaz.');
  const mapping=[];
  for(const row of records){
    const v=row.values;const code=v[0];const base=code.split('-')[0];const system=systems[base[5]];
    if(!system)throw new Error(`${row.sheet}!A${row.row}: bilinmeyen diş kodu.`);
    const config=configs[system];const features={series:base[3],flute:base[4],coating:base[6],form:base[7],blank:base[8],tolerance:base.slice(9,11),pitch:base.slice(11,13),cooling:code.match(/-(ICA|ICAR|ICR)$/)?.[1]??'EXTERNAL',direction:/sol|left/i.test(v[13]??'')?'LEFT':'RIGHT'};
    const diameterCode=base.slice(13);
    let diameter=config.diameters.find(d=>d.code===diameterCode&&(!d.pitchCode||d.pitchCode===features.pitch));
    if(!diameter){
      const numeric=Number(diameterCode.replace(',','.'));
      const key=['M','MF'].includes(system)?(Number.isInteger(numeric)?`M${String(numeric).padStart(2,'0')}`:`M${numeric}`):String(v[24]??`Eski-${diameterCode}-${features.pitch}`);
      diameter={key,label:['M','MF'].includes(system)?key:String(v[24]??key),code:diameterCode,order:String(v[3]??''),...(!['M','MF'].includes(system)?{pitchCode:features.pitch}:{})};
      if(config.diameters.some(d=>d.key===key))throw new Error(`${row.sheet}!A${row.row}: çap eşlemesi belirsiz.`);
      config.diameters.push(diameter);
    }
    features.diameter=diameter.key;
    const labels={series:v[6],flute:v[40],coating:v[9],form:v[20],blank:v[21],tolerance:v[22],pitch:v[28]?`${v[28]} mm`:null};
    for(const component of config.components.filter(c=>c.options)){
      const value=features[component.key];
      if(!component.options.some(o=>(o.id??o.code)===value))component.options.push({id:value,code:value,label:labels[component.key]||`Eski kod ${value}`});
    }
    if(config.fineMetric){const order=String(v[3]).split('.').at(-1);config.pitchOrderCodes[features.pitch]??=order;}
    mapping.push({row,code,base,system,features});
  }
  for(const config of Object.values(configs))validateConfig(config);
  const products=mapping.map(({row,code,base,system,features})=>{
    const config=configs[system];const candidate=resolveCandidate({id:system,groupId:system,version:1,active:false,name:config.name,config,createdAt:''},'standard',features);
    const v=row.values;const technical=Object.fromEntries(['L1','L2','L3','P','DK','D2','SW'].map((k,i)=>[k,num(v[25+i])]));
    for(const value of Object.values(technical))if(value!==null&&!Number.isFinite(value))throw new Error(`${row.sheet}!${row.row}: sayısal ölçü okunamadı.`);
    const notes=[];
    if(system==='UNF'&&String(v[24]).includes('3/4-16')&&Math.abs((technical.P??0)-1.588)<0.000001){technical.P=1.587;notes.push('Kullanıcı onayıyla UNF 3/4-16 hatvesi 1.588 → 1.587. Kaynak değer saklandı.');}
    if(!v[5]||!v[33])notes.push('Kaynakta Türkçe veya İngilizce ürün adı boş.');
    const details={...candidate,code,baseCode:base,articleCode:String(v[1]),shortCode:String(v[2]),diameterCode:String(v[3]),orderCode:String(v[4]),nameTr:v[5]??'',nameEn:v[33]??'',size:v[24]??candidate.size,blank:v[21]??candidate.blank,coating:v[9]??candidate.coating,familyLabel:v[6]??candidate.familyLabel,technical,
      source:{kind:'pdm',hash:document.sha256,sheet:row.sheet,row:row.row,values:v,formulas:row.formulas,featuresEdited:false,notes}};
    return {code,base,system,identityKey:candidate.technicalKey,technicalKey:hash(`pdm:${document.sha256}:${row.sheet}:${row.row}`),details};
  });
  const familyCodes=new Map();const codeFamilies=new Map();const identities=new Map();
  for(const p of products){const {articleCode,shortCode}=p.details;if(!familyCodes.has(articleCode))familyCodes.set(articleCode,new Set());familyCodes.get(articleCode).add(shortCode);if(!codeFamilies.has(shortCode))codeFamilies.set(shortCode,new Set());codeFamilies.get(shortCode).add(articleCode);if(!identities.has(p.identityKey))identities.set(p.identityKey,[]);identities.get(p.identityKey).push(p.code);}
  const sharedCodes=[...codeFamilies].filter(([,families])=>families.size>1).map(([shortCode,families])=>({shortCode,articles:[...families],count:products.filter(p=>p.details.shortCode===shortCode).length}));
  const familyConflicts=[...familyCodes].filter(([,codes])=>codes.size>1).map(([articleCode,codes])=>({articleCode,shortCodes:[...codes],count:products.filter(p=>p.details.articleCode===articleCode).length}));
  return {configs,products,familyCodes,codeFamilies,summary:{sourceHash:document.sha256,total:products.length,sheets:document.sheets.map(s=>({name:s.name,count:s.records.length})),sharedCodes,familyConflicts,duplicateIdentities:[...identities.values()].filter(codes=>codes.length>1),notes:products.filter(p=>p.details.source.notes.length).map(p=>({code:p.code,sheet:p.details.source.sheet,row:p.details.source.row,notes:p.details.source.notes})),excluded:document.sheets.flatMap(s=>s.excluded.map(row=>({sheet:s.name,...row})))}};
}
