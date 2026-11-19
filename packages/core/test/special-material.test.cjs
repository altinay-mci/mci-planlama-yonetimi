const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seeds,expandGroups,resolveCandidate}=require('../dist');
const scheme={id:'m',active:true,config:structuredClone(seeds[0])};
const selections={customLength:['100'],flute:['6'],coating:['1'],form:['2'],blank:['1'],tolerance:['04'],material:['HSS-E-PM']};
const group={kind:'special',schemeId:'m',customerName:'Örnek',selections,diameters:['M12'],cooling:'ICAR',direction:'LEFT'};
test('özel ürün katalog serisi olmadan seçilen malzemeden ad üretir',()=>{
 for(const material of ['HSS-E','HSS-E-PM']){
  const p=expandGroups([{...group,selections:{...selections,material:[material]}}],[scheme])[0];
  assert.match(p.nameTr,new RegExp(material+' /'));assert.match(p.nameEn,new RegExp(material));
  assert.equal(p.features.material,material);assert.equal(p.features.series,undefined);assert.equal(p.familyLabel,'');
  assert.equal(p.articleCode,null);assert.equal(p.baseCode,'');assert.equal(p.diameterCode,null);
 }
});
test('özel üründe eski istemciden gönderilen seri yok sayılır, malzeme zorunludur',()=>{
 const a=expandGroups([group],[scheme])[0];
 const b=expandGroups([{...group,selections:{...selections,series:['4','5','6','7']}}],[scheme]);
 assert.equal(b.length,1);assert.equal(a.technicalKey,b[0].technicalKey);
 for(const material of [[],['yanlış'],['HSS-E','HSS-E-PM']])assert.throws(()=>expandGroups([{...group,selections:{...selections,material}}],[scheme]),/malzemesini seçin/);
 const hss=expandGroups([{...group,selections:{...selections,material:['HSS-E']}}],[scheme])[0];assert.notEqual(a.technicalKey,hss.technicalKey);
});
test('standart ürün serisi ve mevcut kodlaması korunur',()=>{
 const p=resolveCandidate(scheme,'standard',{series:'6',flute:'6',coating:'0',form:'2',blank:'1',tolerance:'04',diameter:'M12'});
 assert.equal(p.baseCode,'180667021040012');assert.notEqual(p.familyLabel,'');assert.equal(p.features.material,undefined);
});
