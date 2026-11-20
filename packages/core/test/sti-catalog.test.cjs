const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seeds,resolveCandidate,validateConfig,addStiCatalogOptions,deriveBlankCode,deriveSemiFinishedCode,defaultProductionRules,catalogTapNames}=require('../dist');
const scheme=config=>({id:'test',groupId:'test',version:1,active:true,name:config.name,config,createdAt:''});
const features={series:'8',flute:'6',coating:'0',form:'2',blank:'5',tolerance:'40',diameter:'M12',cooling:'EXTERNAL',direction:'RIGHT'};
test('STI yalnız M ailesinde; 40 toleransı ve DIN 8140 yalnız istenen dört ailede',()=>{
 for(const config of seeds){validateConfig(config);const option=(key,code)=>config.components.find(c=>c.key===key).options.some(o=>o.code===code);assert.equal(option('series','8'),config.threadSystem==='M');assert.equal(option('tolerance','40'),['M','MF','UNC','UNF'].includes(config.threadSystem));assert.equal(option('blank','5'),['M','MF','UNC','UNF'].includes(config.threadSystem));}
});
test('STI kod, ad, tolerans ve DIN doğru oluşturulur; mevcut seri adları korunur',()=>{
 const config=seeds.find(s=>s.threadSystem==='M'),p=resolveCandidate(scheme(config),'standard',features);
 assert.equal(p.baseCode,'180867025400012');assert.equal(p.familyLabel,'STI Serisi');assert.match(p.nameTr,/^Helicoil Makine Kılavuzu HSS-E \/ Açık Delik \/ M12 \/ 6H Mod \/ Sağ Diş \/ DIN 8140/);assert.match(p.nameEn,/^Helicoil Machine Taps HSS-E/);
 const normal=resolveCandidate(scheme(config),'standard',{...features,series:'6',blank:'1',tolerance:'04'});assert.equal(normal.baseCode,'180667021040012');assert.match(normal.nameTr,/^Makine Kılavuzu HSS-E-PM/);
 const special=resolveCandidate(scheme(config),'special',{...features,material:'HSS-E-PM'});assert.match(special.nameTr,/^Makine Kılavuzu HSS-E-PM/);assert.equal(catalogTapNames(config,'special',features),null);
 const mf=seeds.find(s=>s.threadSystem==='MF');assert.throws(()=>resolveCandidate(scheme(mf),'standard',{...features,pitch:'01',diameter:'M08'}),/Katalog/);
});
test('Tolerans 40 dört ailede ürün koduna katılır; eski 06 seçeneği de korunur',()=>{
 for(const config of seeds.filter(s=>['M','MF','UNC','UNF'].includes(s.threadSystem))){const selected={};for(const c of config.components)if(c.options?.length)selected[c.key]=c.options[0].id??c.options[0].code;Object.assign(selected,{flute:'6',form:'2',tolerance:'40',blank:'5',diameter:config.diameters[0].key});const p=resolveCandidate(scheme(config),'standard',selected);assert.match(p.nameTr,/6H Mod/);assert.equal(p.blank,'DIN 8140');assert.equal(p.features.tolerance,'40');}
 assert.equal(seeds.find(s=>s.threadSystem==='M').components.find(c=>c.key==='tolerance').options.find(o=>o.code==='06').label,'6H Mod');
});
test('Sürüm eki mevcut özel ayarları değiştirmez; tekrar çalıştırılabilir ve kod çakışmasını reddeder',()=>{
 const original=structuredClone(seeds[0]);original.components.find(c=>c.key==='series').options=original.components.find(c=>c.key==='series').options.filter(o=>o.code!=='8');original.components.find(c=>c.key==='tolerance').options=original.components.find(c=>c.key==='tolerance').options.filter(o=>o.code!=='40');original.components.find(c=>c.key==='blank').options=original.components.find(c=>c.key==='blank').options.filter(o=>o.code!=='5');original.name='Özel M algoritması';const before=JSON.stringify(original),next=addStiCatalogOptions(original);assert.equal(JSON.stringify(original),before);assert.equal(next.name,original.name);assert.deepEqual(addStiCatalogOptions(next),next);for(const c of original.components)assert.deepEqual(next.components.find(n=>n.key===c.key).options?.slice(0,c.options?.length),c.options);
 const conflict=structuredClone(original);conflict.components.find(c=>c.key==='series').options.push({id:'8',code:'8',label:'Başka seri'});assert.throws(()=>addStiCatalogOptions(conflict),/başka bir tanım/);
});
test('DIN 8140 Blank kodlaması ve STI yarı mamul kimliği desteklenir',()=>{
 assert.equal(deriveBlankCode({flute:'6',material:'HSS',diameter:'M12',din:'DIN 8140',threadSystem:'M'},defaultProductionRules.blank),'ST-BL-HSS-M12-D8140');
 assert.equal(deriveSemiFinishedCode('180867025400012'),'8670-25400012');
});
