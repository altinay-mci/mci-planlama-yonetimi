const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seeds,resolveCandidate,expandGroups,deriveBlankCode,deriveSemiFinishedCode,defaultProductionRules}=require('../dist');
test('standart üründe DIN normsuz tüm diş tiplerinde ad ve kod üretir',()=>{
 for(const config of seeds){
  const scheme={id:'s',active:true,config},selected={diameter:config.diameters[0].key};
  for(const c of config.components)if(c.options?.length)selected[c.key]=c.options[0].id??c.options[0].code;
  selected.flute='6';selected.form='2';selected.blank='0';
  const p=resolveCandidate(scheme,'standard',selected);
  assert.doesNotMatch(p.nameTr,/DIN|OAL/);assert.doesNotMatch(p.nameEn,/DIN|OAL/);
  assert.doesNotMatch(p.nameTr,/\/\s*\//);assert.equal(p.features.blank,'0');assert.equal(p.blank,'');assert.equal(p.baseCode[8],'0');
  const normal=resolveCandidate(scheme,'standard',{...selected,blank:'1'});
  assert.match(normal.nameTr,/DIN 376/);assert.notEqual(p.articleCode,normal.articleCode);assert.notEqual(p.technicalKey,normal.technicalKey);
  const group={schemeId:'s',kind:'standard',selections:Object.fromEntries(Object.entries(selected).filter(([k])=>k!=='diameter').map(([k,v])=>[k,[v]])),diameters:[selected.diameter],cooling:'EXTERNAL',direction:'RIGHT'};
  assert.equal(expandGroups([group],[scheme]).length,1);
  const blank=deriveBlankCode({flute:'6',material:'PM',diameter:config.diameters[0].label,din:'',noDin:true,threadSystem:config.threadSystem},defaultProductionRules.blank);
  assert.doesNotMatch(blank,/-D\d|OAL/);assert.match(blank,/-ND$/);assert.match(deriveSemiFinishedCode(p.baseCode),/0/);
  if(config.threadSystem==='BSP')assert.match(p.nameTr,/G1\/8/);
 }
});
test('boş DIN yalnız açık normsuz seçimde kabul edilir',()=>{
 assert.throws(()=>deriveBlankCode({flute:'6',material:'PM',diameter:'M12',din:''},defaultProductionRules.blank),/DIN normu/);
 assert.throws(()=>deriveBlankCode({flute:'6',material:'PM',diameter:'M12',din:'DINbad',noDin:true},defaultProductionRules.blank),/DIN normu/);
});
