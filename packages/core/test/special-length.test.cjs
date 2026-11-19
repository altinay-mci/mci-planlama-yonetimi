const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seeds,expandGroups,resolveCandidate,suffix}=require('../dist');
const scheme={id:'m',groupId:'m',version:1,active:true,name:seeds[0].name,config:structuredClone(seeds[0]),createdAt:''};
const selections={material:['HSS-E'],customLength:['100'],flute:['4'],form:['3'],coating:['0'],tolerance:['08']};
const group={schemeId:'m',kind:'special',customerName:'Test',selections,diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
test('özel boy DIN seçimi gerektirmez; ad ve kod sonunda görünür',()=>{
 const p=expandGroups([group],[scheme])[0];
 assert.match(p.nameTr,/Boy 100 mm/);assert.match(p.nameEn,/OAL 100 mm/);
 assert.doesNotMatch(p.nameTr,/DIN/);assert.doesNotMatch(p.nameEn,/DIN/);
 assert.equal(p.features.customLength,'100');assert.equal(p.features.blank,undefined);
 assert.equal(p.articleCode,null);assert.equal(p.familyLabel,'');
 assert.equal(suffix('1234567890',p.cooling,p.features.direction,p.features.customLength),'1234567890-OAL100');
 assert.equal(suffix('1234567890','ICAR','LEFT','100'),'1234567890-ICAR-L-OAL100');
});
test('boy teknik kimliğe dahildir; virgül ve gereksiz sıfırlar normalleşir',()=>{
 const get=(length)=>expandGroups([{...group,selections:{...selections,customLength:[length]}}],[scheme])[0];
 assert.notEqual(get('100').technicalKey,get('120').technicalKey);
 assert.equal(get('100,500').technicalKey,get('100.5').technicalKey);
 assert.equal(suffix('1234567890','EXTERNAL','RIGHT','100,500'),'1234567890-OAL100.5');
});
test('eksik/geçersiz boy ve Mikro kod sınırı önizleme aşamasında reddedilir',()=>{
 for(const customLength of [[],[''],['0'],['-1'],['NaN'],['100 mm'],['1.1234'],['100001'],['100','120']])assert.throws(()=>expandGroups([{...group,selections:{...selections,customLength}}],[scheme]),/Özel boy/);
 assert.throws(()=>suffix('1234567890','ICAR','LEFT','1000.123'),/25 karakter/);
 assert.equal(suffix('12345','ICAR','LEFT','1000.123'),'12345-ICAR-L-OAL1000.123');
});
test('eski özel kayıt çözümlemesi ve standart DIN kodlaması korunur',()=>{
 const f={series:'6',flute:'4',form:'3',blank:'2',coating:'0',tolerance:'08',diameter:'M12'};
 assert.match(resolveCandidate(scheme,'special',f).nameTr,/DIN 371/);
 const p=resolveCandidate(scheme,'standard',{...f,customLength:'100'});
 assert.match(p.nameTr,/DIN 371/);assert.equal(p.features.customLength,undefined);
 assert.equal(suffix(p.baseCode,'EXTERNAL'),p.baseCode);
});
test('özel üründe DIN seçilebilir; özel boya geçiş ve geri dönüş doğru ad/kod üretir',()=>{
 const {customLength,...dinSelections}=selections;
 const din=expandGroups([{...group,selections:{...dinSelections,blank:['2']}}],[scheme])[0];
 assert.match(din.nameTr,/DIN 371/);assert.doesNotMatch(din.nameTr,/Boy/);
 assert.equal(din.features.blank,'2');assert.equal(din.features.customLength,undefined);
 assert.equal(suffix('1234567890',din.cooling,din.features.direction,din.features.customLength),'1234567890');
 const custom=expandGroups([group],[scheme])[0];
 assert.notEqual(din.technicalKey,custom.technicalKey);
 const back=resolveCandidate(scheme,'special',{...din.features});
 assert.equal(back.technicalKey,din.technicalKey);assert.match(back.nameTr,/DIN 371/);
 assert.throws(()=>expandGroups([{...group,selections:dinSelections}],[scheme]),/Blank/);
});
