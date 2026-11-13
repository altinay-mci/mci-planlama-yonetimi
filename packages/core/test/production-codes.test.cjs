const {test}=require('node:test');
const assert=require('node:assert/strict');
const {deriveSemiFinishedCode,deriveBlankCode,defaultProductionRules}=require('../dist');
test('kaplamasız ve TiN mamul aynı yarı mamul koduna bağlanır',()=>{
  assert.equal(deriveSemiFinishedCode('180747031080003'),'7470-31080003');
  assert.equal(deriveSemiFinishedCode('180747131080003'),'7470-31080003');
  assert.equal(deriveSemiFinishedCode('180747131080003-ICAR-L'),'7470-31080003-ICAR-L');
  assert.throws(()=>deriveSemiFinishedCode('1234567890'),/teknik mamul kodu/);
});
test('Blank HL/ST, HSS/PM ve yalnız DIN376 eki kullanır',()=>{
  const rules={prefixByFlute:{'4':'HL','5':'ST'}};
  const sample={flute:'4',material:'HSS',diameter:'M03',din:'DIN371'};
  assert.equal(deriveBlankCode(sample,rules),'HL-BL-HSS-M03');
  assert.equal(deriveBlankCode({...sample,material:'PM'},rules),'HL-BL-PM-M03');
  assert.equal(deriveBlankCode({...sample,flute:'5'},rules),'ST-BL-HSS-M03');
  assert.equal(deriveBlankCode({...sample,din:'DIN 376'},rules),'HL-BL-HSS-M03 DIN376');
  for(const din of ['DIN374','DIN5156'])assert.equal(deriveBlankCode({...sample,din},rules),'HL-BL-HSS-M03');
  assert.throws(()=>deriveBlankCode({...sample,flute:'7'},rules),/henüz tanımlı değil/);
  for(const flute of ['5','6','7','8'])assert.equal(deriveBlankCode({...sample,flute},defaultProductionRules.blank),'ST-BL-HSS-M03-D371');
});

test('Yeni Blank biçimi tüm DIN normlarında -D eki ve diş tipi kullanır',()=>{
 const rules=defaultProductionRules.blank,sample={flute:'4',material:'PM',diameter:'6-40',threadSystem:'UNJF',din:'DIN 371'};
 assert.equal(deriveBlankCode(sample,rules),'HL-BL-PM-UNJF6-40-D371');
 assert.equal(deriveBlankCode({...sample,material:'HSS',diameter:'G1/4',threadSystem:'BSP',din:'DIN5156'},rules),'HL-BL-HSS-G1/4-D5156');
 for(const norm of ['371','374','376','5156'])assert.equal(deriveBlankCode({...sample,diameter:'M08',threadSystem:'M',din:'DIN '+norm},rules),'HL-BL-PM-M08-D'+norm);
 assert.equal(deriveBlankCode({...sample,flute:'6',material:'HSS',diameter:'M12',threadSystem:'MF',din:'DIN374'},rules),'ST-BL-HSS-MF12-D374');
 assert.equal(deriveBlankCode({...sample,diameter:'1/2-13',threadSystem:'UNC'},rules),'HL-BL-PM-UNC1/2-13-D371');
 assert.equal(deriveBlankCode({...sample,diameter:'10-32',threadSystem:'UNF'},rules),'HL-BL-PM-UNF10-32-D371');
 assert.equal(deriveBlankCode({...sample,diameter:'UNJF 6-40'},rules),'HL-BL-PM-UNJF6-40-D371');
 assert.throws(()=>deriveBlankCode({...sample,threadSystem:'UNS'},rules),/öneki/);
 assert.throws(()=>deriveBlankCode({...sample,diameter:'M03',threadSystem:'M',din:'DIN999'},rules),/etkin değil/);
 assert.throws(()=>deriveBlankCode({...sample,material:'HSS',diameter:'1.1/8-7',threadSystem:'UNC',din:'DIN5156'},rules),/25 karakter/);
});
