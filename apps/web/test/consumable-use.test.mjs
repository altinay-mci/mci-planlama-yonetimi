import {test} from 'node:test';import assert from 'node:assert/strict';import {validUse,parseUseQuantity} from '../src/consumable-use.ts';
const use={consumableId:'test',quantity:1,unitIndex:1};
test('sarf seçimi yalnız malzeme, miktar ve birimle geçerlidir',()=>{assert.equal(validUse(use),true);assert.equal(validUse({...use,quantity:0.25,unitIndex:4}),true)});
test('virgüllü sarf miktarı ve ondalık hassasiyeti korunur',()=>{assert.equal(parseUseQuantity('0,25'),0.25);assert.equal(parseUseQuantity('0,'),0);assert.ok(Number.isNaN(parseUseQuantity('1e3')));assert.ok(Number.isNaN(parseUseQuantity('0,0000000001')));assert.equal(validUse({...use,quantity:0.000000001}),true)});
test('eksik malzeme, geçersiz birim ve sıfır/negatif miktar kabul edilmez',()=>{for(const quantity of [0,-1,NaN,Infinity,1000001])assert.equal(validUse({...use,quantity}),false);for(const unitIndex of [0,5,1.5])assert.equal(validUse({...use,unitIndex}),false);assert.equal(validUse({...use,consumableId:''}),false)});
