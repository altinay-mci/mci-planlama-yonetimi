import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gramsInputToKg,kgToGramsInput} from '../src/recipe-weight.ts';
test('tam sayılar doğrudan gramdır: 100 g = 0,1 kg; 1000 g = 1 kg',()=>{
 assert.equal(gramsInputToKg('100'),0.1);assert.equal(gramsInputToKg('1000'),1);assert.equal(gramsInputToKg(' 100 '),0.1);
});
test('ondalık gramlar virgül veya nokta kabul eder; küçük değerler de gramdır',()=>{
 assert.equal(gramsInputToKg('114,383'),0.114383);assert.equal(gramsInputToKg('114.383'),0.114383);assert.equal(gramsInputToKg('0.1'),0.0001);assert.equal(gramsInputToKg(',5'),0.0005);assert.equal(gramsInputToKg('0,000001'),0.000000001);
});
test('kayıtlı kg değerleri gram olarak açılır; kaydet/aç miktarı değiştirmez',()=>{
 assert.equal(kgToGramsInput(0.1),'100');assert.equal(kgToGramsInput(0.114383),'114,383');
 for(const kg of [0.1,0.114383,0.11485,0.000000001,0.1672,1,100000])assert.equal(gramsInputToKg(kgToGramsInput(kg)),kg);
});
test('boş, negatif, hatalı veya saklama hassasiyetini aşan gramaj kabul edilmez',()=>{
 for(const value of ['', '0','-100','1,2.3','1e3','NaN','0,0000001','100000001'])assert.equal(gramsInputToKg(value),null);
});
