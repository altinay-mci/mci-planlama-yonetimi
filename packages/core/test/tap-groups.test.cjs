const {test}=require('node:test'),assert=require('node:assert/strict');
const {seeds,resolveCandidate,expandGroups,formCompatibility,deriveSemiFinishedCode}=require('../dist/index.js');
test('hand taps allow all six forms for every flute while other groups keep compatibility rules',()=>{
 for(const source of seeds){
  const config=structuredClone(source);config.components.find(c=>c.key==='mainGroup').fixed='182';
  assert.equal(formCompatibility(config),undefined);
  const form=config.components.find(c=>c.key==='form'),flute=config.components.find(c=>c.key==='flute');
  assert.deepEqual(form.options.map(o=>o.label),['Form A','Form B','Form C','Form D','Form E','Form F']);
  const selections=Object.fromEntries(config.components.filter(c=>c.options?.length).map(c=>[c.key,[c.options[0].id??c.options[0].code]]));
  selections.form=form.options.map(o=>o.id??o.code);selections.flute=flute.options.map(o=>o.id??o.code);
  const items=expandGroups([{schemeId:'hand',kind:'standard',selections,diameters:[config.diameters[0].key],cooling:'EXTERNAL',direction:'RIGHT'}],[{id:'hand',active:true,config}]);
  assert.equal(items.length,form.options.length*flute.options.length);assert(items.every(c=>c.baseCode.startsWith('182')));
  for(const prefix of ['180','183','184']){config.components.find(c=>c.key==='mainGroup').fixed=prefix;assert.deepEqual(formCompatibility(config),source.formCompatibility)}
 }
});
test('standard tap groups use separate prefix/name/identity and preserve legacy 180',()=>{
 for(const source of seeds){const names=[];for(const prefix of ['180','182','183','184']){const config=structuredClone(source);config.components.find(c=>c.key==='mainGroup').fixed=prefix;const features=Object.fromEntries(config.components.filter(c=>c.options?.length).map(c=>[c.key,c.options[0].id??c.options[0].code]));features.diameter=config.diameters[0].key;features.form=formCompatibility(config)?.[features.flute]?.[0]??formCompatibility(source)?.[features.flute]?.[0]??features.form;const scheme={id:'s',active:true,config};const candidate=resolveCandidate(scheme,'standard',features);assert(candidate.baseCode.startsWith(prefix));if(prefix==='182'){assert(candidate.nameTr.startsWith('El Kılavuzu Seti HSS /'));assert(candidate.nameEn.startsWith('Hand Tap Set HSS /'));assert(!candidate.nameTr.includes('HSS-E'));}if(prefix==='183')assert(candidate.nameTr.startsWith('Helicoil Makine Kılavuzu'));if(prefix==='184')assert(candidate.nameEn.startsWith('Long Shank Machine Taps'));names.push(candidate);const expanded=expandGroups([{schemeId:'s',kind:'standard',selections:Object.fromEntries(Object.entries(features).filter(([key])=>key!=='diameter').map(([key,value])=>[key,[value]])),diameters:[features.diameter],cooling:'EXTERNAL',direction:'RIGHT'}],[scheme]);assert.equal(expanded[0].baseCode,candidate.baseCode)}assert.equal(new Set(names.map(c=>c.technicalKey)).size,4);assert.equal(new Set(names.map(c=>c.articleCode)).size,1,'Internal article codes stay unchanged until manual series/DIN/tolerance definitions differ');}
});
test('semi codes keep existing internal algorithm without an additional group prefix',()=>{const code='180667132080003';const legacy=deriveSemiFinishedCode(code);for(const prefix of ['182','183','184'])assert.equal(deriveSemiFinishedCode(prefix+code.slice(3)),legacy);assert.throws(()=>deriveSemiFinishedCode('181'+code.slice(3)),/önek/);});
