import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {changeSelection,isMultipleSelection,toggleMfPairs} from '../src/generation-selection.ts';
const config=JSON.parse(readFileSync(new URL('../../../packages/core/src/schemes.json',import.meta.url)))[0];
const initial={series:['6'],flute:['4'],coating:['0'],form:['3'],blank:['1'],tolerance:['04']};
test('tekli/toplu moduna bağlı olmadan kanal, seri, kaplama, form ve tolerans çoklu seçilir',()=>{
  for(const [key,value] of [['series','7'],['flute','5'],['coating','1'],['form','5'],['tolerance','08']]){
    assert.equal(isMultipleSelection(key),true);
    const next=changeSelection(initial,key,value,config);
    assert.deepEqual(next[key],[...initial[key],value]);
    assert.deepEqual(changeSelection(next,key,value,config)[key],initial[key]);
  }
  assert.equal(isMultipleSelection('blank'),false);
});
test('Form B mevcut kanal seçimini koruyarak Straight Gun Point ekler',()=>{
  const next=changeSelection(initial,'form','2',config);
  assert.deepEqual(next.flute,['4','6']);assert.deepEqual(next.form,['3','2']);
  assert.deepEqual(initial.flute,['4']);
});
test('kanal seçimi değiştiğinde geçersiz form çıkar, former için C kalır',()=>{
  const next=changeSelection({...initial,flute:['4','7'],form:['3','5']},'flute','4',config);
  assert.deepEqual(next.flute,['7']);assert.deepEqual(next.form,['3']);
});
test('MF hatvesinde ikinci seçim ilkini kaldırmaz; tekrar tıklamak yalnız o hatveyi çıkarır',()=>{
  assert.equal(isMultipleSelection('pitch'),true);
  const mf={...config,fineMetric:true};
  const a=changeSelection({...initial,pitch:['03']},'pitch','04',mf);
  const b=changeSelection(a,'pitch','05',mf);assert.deepEqual(b.pitch,['03','04','05']);
  assert.deepEqual(changeSelection(b,'pitch','04',mf).pitch,['03','05']);
});
test('MF eşleşme tablosunda seçim başka satırı değiştirmez ve tekrar seçme çoğaltmaz',()=>{
  const a=[{diameter:'M06',pitch:'01'},{diameter:'M06',pitch:'02'}];
  const b=toggleMfPairs(a,[{diameter:'M14',pitch:'03'},{diameter:'M14',pitch:'05'}],true);
  assert.equal(b.length,4);assert.equal(toggleMfPairs(b,a,true).length,4);
  assert.deepEqual(toggleMfPairs(b,[{diameter:'M06',pitch:'01'}],false),[{diameter:'M06',pitch:'02'},{diameter:'M14',pitch:'03'},{diameter:'M14',pitch:'05'}]);
  assert.equal(a.length,2);
});
