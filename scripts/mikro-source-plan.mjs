import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {seeds,resolveCandidate,validateConfig} from '../packages/core/dist/index.js';
export const guid=value=>String(value??'').replace(/[{}]/g,'').toLowerCase();
export const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const group=(rows,fn)=>{const m=new Map();for(const row of rows){const k=fn(row);if(!m.has(k))m.set(k,[]);m.get(k).push(row)}return m};
const trim=v=>String(v??'').trim();
const systems={'3':'UNJF','4':'BSP','5':'UNC','6':'UNF','7':'M','8':'MF'};
const active=s=>!s.sto_iptal&&!s.sto_pasif_fl;
export function readMikroSource(){const {folder}=JSON.parse(readFileSync('.local/mikro-api/current-source.json'));const manifest=JSON.parse(readFileSync(folder+'/manifest.json'));if(!manifest.complete||manifest.database!=='MikroDesktop_SBACNC_TEST')throw Error('Tamamlanmış test kaynağı gerekli');const data={folder,manifest};for(const [key,spec]of Object.entries(manifest.tables)){const bytes=readFileSync(folder+'/'+key+'.json');if(createHash('sha256').update(bytes).digest('hex')!==spec.sha256)throw Error(key+' kaynak özeti uyuşmuyor');data[key]=JSON.parse(bytes);if(data[key].length!==spec.count)throw Error(key+' kaynak sayısı uyuşmuyor')}return data}
export function buildMikroSourcePlan(d){
 const issues=[],issue=(code,category,message)=>issues.push({code,category,message});
 const sourceHash=hash(Object.fromEntries(Object.entries(d.manifest.tables).map(([k,v])=>[k,v.sha256])));
 const stocks=new Map(d.stocks.map(s=>[s.sto_kod,s])),users=new Map(d.userFields.map(u=>[guid(u.Record_uid),u])),definitions=new Map(d.definitions.map(u=>[u.uru_stok_kod,u])),recipeRows=group(d.recipes,r=>r.rec_anakod),routeRows=group(d.routes,r=>r.URt_RotaUrunKodu);
 if(stocks.size!==d.stocks.length)throw Error('Tekrarlanan kaynak stok kodu');
 const configs=Object.fromEntries(seeds.map(seed=>{const c=structuredClone(seed);delete c.formCompatibility;c.sourceOnly=true;c.name='Mikro kaynak · '+c.threadSystem;return [c.threadSystem,c]}));
 const generic={name:'Mikro kaynak · Kod eşlemesi gerekli',threadSystem:'SOURCE',sourceOnly:true,components:[{key:'mainGroup',label:'Kaynak sınıfı',width:1,fixed:'0'},{key:'diameter',label:'Kaynak ölçüsü',width:1,variable:true}],diameters:[{key:'UNKNOWN',label:'Kaynak ölçüsü kontrol edilmeli',code:'0',order:'0'}],articleFields:['mainGroup'],nameTemplateTr:'{size}',nameTemplateEn:'{size}'};configs.SOURCE=generic;
 const products=[];
 for(const stock of d.stocks.filter(s=>Number(s.sto_cins)===4)){
  const code=stock.sto_kod;if(!/^18[0-4]/.test(code)){issue(code,'scope','Mamul cinsinde ancak 180/181/182/183/184 kod aileleri dışında; türü doğrulanmalı.');continue}
  const kind=code.startsWith('181')?'special':'standard',u=users.get(guid(stock.sto_Guid))??{},notes=[];
  const base=code.replace(/\s*-(?:ICA|ICAR|ICR)(?:-L)?$/i,'').replace(/-L$/i,'');const cooling=code.match(/-(ICAR|ICA|ICR)(?:-L)?$/i)?.[1]?.toUpperCase()??'EXTERNAL';
  const direction=/-L$/i.test(code)||/sol|left/i.test(u.Kesme_Yonu??'')?'LEFT':'RIGHT';
  let system=kind==='standard'?systems[base[5]]:trim(u.Dis_Tipi).toUpperCase();if(system==='G')system='BSP';if(!configs[system])system='SOURCE';const threadSystem=system;const prefix=code.slice(0,3);if(kind==='standard'&&system!=='SOURCE'&&['182','183','184'].includes(prefix)){const scoped=system+'_'+prefix;if(!configs[scoped]){configs[scoped]=structuredClone(configs[system]);configs[scoped].components.find(c=>c.key==='mainGroup').fixed=prefix;configs[scoped].name='Mikro kaynak · '+prefix+' · '+system;}system=scoped;}
  let features={diameter:'UNKNOWN',cooling,direction},candidate=null,locked=system==='SOURCE';
  if(system!=='SOURCE'){
   const c=configs[system];const raw=kind==='standard'?{series:base[3],flute:base[4],coating:base[6],form:base[7],blank:base[8],tolerance:base.slice(9,11),pitch:base.slice(11,13)}:{series:trim(u.Katalog_Tipi_Kodlama),flute:trim(u.Kanal_Kodu),coating:trim(u.Kaplama_Kodu),form:trim(u.Form).replace(/^Form\s*/i,''),blank:'',tolerance:'',pitch:''};
   if(kind==='special'){raw.form=c.components.find(x=>x.key==='form')?.options.find(o=>o.label.replace(/^Form\s*/i,'')===raw.form)?.code??raw.form;for(const [key,col]of [['blank','Blank_Tipi'],['tolerance','Tolerans']])raw[key]=c.components.find(x=>x.key===key)?.options.find(o=>o.label===u[col])?.code??'';}
   features={...features,...raw};
   try{
    for(const component of c.components.filter(x=>x.options)){const value=raw[component.key];if(!value||!/^\d+$/.test(value))throw Error('Eksik '+component.key);if(!component.options.some(o=>(o.id??o.code)===value))component.options.push({id:value,code:value,label:trim({series:u.Katalog_serisi,flute:u.Tool_Type,coating:u.Kaplama,form:u.Form,blank:u.Blank_Tipi,tolerance:u.Tolerans,pitch:u.Dis_Adimi_P?u.Dis_Adimi_P+' mm':''}[component.key])||'Kaynak kod '+value});}
    const diameterCode=kind==='standard'?base.slice(13):'';let diameter=kind==='standard'?c.diameters.find(x=>x.code===diameterCode&&(!x.pitchCode||x.pitchCode===raw.pitch)):c.diameters.find(x=>x.label===u.D1_Cap_Olcusu_);
    if(!diameter&&kind==='standard'){
     if(!/^[\d.,]+$/.test(diameterCode))throw Error('Çap kodu okunamadı');const n=Number(diameterCode.replace(',','.'));const label=['M','MF'].includes(threadSystem)?'M'+(Number.isInteger(n)?String(n).padStart(2,'0'):String(n)):trim(u.D1_Cap_Olcusu_);if(!label)throw Error('Nominal ölçü eşleşmedi');
     const key=c.diameters.some(x=>x.key===label)?label+'-SRC-'+diameterCode+'-'+raw.pitch:label;diameter={key,label,code:diameterCode,order:trim(u.Cap_Kodu)||(['M','MF'].includes(threadSystem)?n.toFixed(3):'0'),...(!['M','MF'].includes(threadSystem)?{pitchCode:raw.pitch}:{})};c.diameters.push(diameter);
    }
    if(!diameter)throw Error('Nominal ölçü eşleşmedi');features.diameter=diameter.key;
    if(kind==='special')throw Error('Eski özel ürünün kodu aynen korunur; yeniden kodlanmaz');
    candidate=resolveCandidate({id:system,config:c},kind,features);if(candidate.baseCode!==base){locked=true;notes.push('Kaynak kod güncel bileşenlerle bire bir yeniden üretilemiyor.');}
   }catch(e){locked=true;notes.push(e.message);if(!c.diameters.some(x=>x.key===features.diameter))features.diameter=c.diameters[0].key;}
  }
  if(locked)issue(code,'coding',kind==='special'?'181 eski özel ürün; kod/özellik eşlemesi kaynak olarak korunur.':notes.join(' ')||'Kod algoritması eşlemesi kontrol edilmeli.');
  const technical={};for(const [key,column]of Object.entries({D1:'D1_Cap_Olcusu_',L1:'Tam_Uzunluk_L1',L2:'Dis_Boyu_L2',L3:'Kullanilabilir_Uzunluk_L3',P:'Dis_Adimi_P',DK:'On_Delik_Capi_DK',D2:'Saft_Capi_D2',SW:'Kare_Genisligi_SW'})){
   const value=trim(u[column]);if(!value){technical[key]=null;continue}const n=/^\d+(?:[.,]\d+)?$/.test(value)?Number(value.replace(',','.')):NaN;technical[key]=Number.isFinite(n)&&n>0?n:null;
   if(technical[key]===null&&key!=='D1')issue(code,'technical',column+': sayısal/pozitif ölçü olarak okunamadı; ham değer saklandı.');
  }
  const article=kind==='standard'?(trim(u.Kisa_Article_Kodu)||candidate?.articleCode||null):null,shortCode=kind==='standard'?(trim(u.Musteri_Grup_Kodu)||(/^\d{4}$/.test(stock.sto_kisa_ismi)?stock.sto_kisa_ismi:null)):null,diameterCode=kind==='standard'?(trim(u.Cap_Kodu)||candidate?.diameterCode||null):null;
  if(kind==='standard'&&!trim(u.Kisa_Article_Kodu))issue(code,'source','Kısa article kaynakta boş; algoritma eşleşmesi ayrıca kaydedildi.');
  const definition=definitions.get(code);if(!definition)issue(code,'definition','Mikro ürün tanıtım kartı bulunamadı.');
  products.push({stock,u,kind,base,system,features,candidate,locked,notes,technical,article,shortCode,diameterCode,familyKey:article??'KAYNAK:'+code,definition,identityKey:candidate?.technicalKey??hash({database:d.manifest.database,guid:guid(stock.sto_Guid)}),active:active(stock)});
 }
 for(const config of Object.values(configs))validateConfig(config);
 const familyCodes=group(products.filter(p=>p.kind==='standard'),p=>p.familyKey),shortOwners=group(products.filter(p=>p.shortCode),p=>p.shortCode);
 const conflicts={families:[],shortCodes:[],identities:[]};for(const [key,rows]of familyCodes){const values=[...new Set(rows.map(p=>p.shortCode).filter(Boolean))];if(values.length>1){conflicts.families.push({articleCode:key,shortCodes:values,count:rows.length});for(const p of rows)issue(p.stock.sto_kod,'family','Aynı article ailesinde birden fazla kısa kod var; kaynak değer korunur.')}}
 for(const [key,rows]of shortOwners){const values=[...new Set(rows.map(p=>p.familyKey))];if(values.length>1){conflicts.shortCodes.push({shortCode:key,articleCodes:values,count:rows.length});for(const p of rows)issue(p.stock.sto_kod,'family','Farklı article ailelerinde aynı kısa kod var; kaynak değer korunur.')}}
 for(const rows of group(products,p=>p.identityKey).values())if(rows.length>1){conflicts.identities.push(rows.map(p=>p.stock.sto_kod));for(const p of rows)issue(p.stock.sto_kod,'identity','Aynı teknik kimliğe karşılık birden fazla kaynak kodu var; birleştirilmedi.');}
 const intermediate=d.stocks.filter(s=>Number(s.sto_cins)===3).map(stock=>({stock,stage:/^(HL|ST)-BL-/i.test(stock.sto_kod)?'blank':'semi'})),cardByCode=new Map(intermediate.map(c=>[c.stock.sto_kod,c]));
 const primaryRows=code=>(recipeRows.get(code)??[]).filter(r=>!r.rec_iptal&&Number(r.rec_cinsi)===0&&!r.rec_tanimkod&&Number(r.rec_anatipi)===0&&Number(r.rec_tuketim_tur)===0&&Number(r.rec_uretim_tuketim)===0);
 const oneComponent=(code,stage)=>{const all=primaryRows(code);return all.length===1&&Number(all[0].rec_anabirim)===1&&Number(all[0].rec_tuketim_birim)===1&&Number(all[0].rec_anamiktar)>0&&Number(all[0].rec_tuketim_miktar)>0&&cardByCode.get(all[0].rec_tuketim_kod)?.stage===stage?all[0]:null};
 const importedLinks=[],links=[];for(const p of products){const r=oneComponent(p.stock.sto_kod,'semi');const semi=r&&cardByCode.get(r.rec_tuketim_kod);if(trim(p.u.Uretici_Tipi)==='İthal Ürün'){if(r)importedLinks.push({product:p,semi:semi.stock.sto_kod,finishedRecipe:r});else issue(p.stock.sto_kod,'importedSemi','İthal yarı mamul stok kartı ve mamul kaplama bağlantısı oluşturulmalı.');continue}const b=semi&&oneComponent(semi.stock.sto_kod,'blank');if(!r||!b){issue(p.stock.sto_kod,'chain','Mamul → yarı mamul → Blank zinciri tek bileşenli mevcut modele uymuyor veya eksik.');continue}links.push({product:p,semi:semi.stock.sto_kod,blank:b.rec_tuketim_kod,finishedRecipe:r,semiRecipe:b});}
 const routes=[];let orphanRouteRows=0,orphanRouteCodes=0;for(const [code,rows]of routeRows){if(!stocks.has(code)){orphanRouteRows+=rows.length;orphanRouteCodes++;issue(code,'orphanRoute',rows.length+' rota satırının stok kartı kaynakta bulunamadı; çalışma kartına dönüştürülmedi.');continue}const usable=rows.filter(r=>!r.URt_iptal&&Number(r.URt_cinsi)===0).sort((a,b)=>Number(a.URt_SatirNo)-Number(b.URt_SatirNo));if(!usable.length)continue;const notes=[];
  if(usable.some(r=>Number(r.URt_RotaIsMerkeziveSureTespitTipi)!==1))notes.push('Süre kaynağı operasyon detayında; ekranda kayıtlı rota süreleri gösterilir.');if(usable.some(r=>!r.URt_IsmerkeziveyaGrupKod))notes.push('Kaynakta iş merkezi/grup eksik.');if(usable.some(r=>Number(r.URt_UretimMiktari)!==1))notes.push('Kaynak üretim miktarı 1 değil; süre hesabı kontrol edilmeli.');
  if(notes.length)issue(code,'route',notes.join(' '));routes.push({code,rows:usable,notes,steps:usable.map(r=>({operationCode:r.URt_OpKod,description:r.URt_Aciklama||d.operations.find(o=>o.Op_Kodu===r.URt_OpKod)?.Op_Aciklama||r.URt_OpKod,workCenterType:Number(r.URt_ismerkezi_tipi)===1?'group':'center',workCenterCode:r.URt_IsmerkeziveyaGrupKod,setupSeconds:Number(r.URt_SabitHazirlikSuresi),runSeconds:Number(r.URt_DegiskenOperasyonSuresi)}))});}
 const raw=d.stocks.filter(s=>Number(s.sto_cins)===11&&['KG','KİLOGRAM','KILOGRAM'].includes(s.sto_birim1_ad));
 const summary={database:d.manifest.database,readAt:d.manifest.readAt,sourceHash,sourceCounts:Object.fromEntries(Object.entries(d.manifest.tables).map(([k,v])=>[k,v.count])),products:products.length,standard:products.filter(p=>p.kind==='standard').length,special:products.filter(p=>p.kind==='special').length,lockedCoding:products.filter(p=>p.locked).length,intermediate:intermediate.length,blank:intermediate.filter(p=>p.stage==='blank').length,semi:intermediate.filter(p=>p.stage==='semi').length,raw:raw.length,linkedProducts:links.length,routeCards:routes.length,routeLines:routes.reduce((n,r)=>n+r.steps.length,0),orphanRouteRows,orphanRouteCodes,issueCount:issues.length,issuesByCategory:Object.fromEntries([...group(issues,i=>i.category)].map(([k,v])=>[k,v.length]))};
 return {sourceHash,products,configs,stocks,users,definitions,recipeRows,routeRows,intermediate,cardByCode,raw,links,importedLinks,routes,familyCodes,shortOwners,conflicts,issues,summary,primaryRows};
}
