import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changeAlternativeGroup,effectiveGrams,normalizeDefaults,recipeLinePayload,selectDefault,validBlankRecipe} from '../src/blank-recipe-lines.ts';
const line=(id,grams,group=0,preferred=false)=>({uiId:id,rawId:id,grams,alternativeGroup:group,preferred});
test('birlikte tüketim ile alternatifler aynı reçetede ayrı hesaplanır',()=>{
 const rows=[line('a','100'),line('b','50'),line('c','20',1,true),line('d','30',1),line('e','5',2,true),line('f','10',2)];
 assert.equal(validBlankRecipe(rows),true);assert.equal(effectiveGrams(rows),175);
 const changed=selectDefault(rows,'d');assert.equal(effectiveGrams(changed),185);assert.equal(changed[2].preferred,false);assert.equal(changed[4].preferred,true);
 assert.deepEqual(recipeLinePayload(rows).map(l=>l.kg),[0.1,0.05,0.02,0.03,0.005,0.01]);
});
test('grup değişimi ve varsayılan silinmesi her grupta bir seçim bırakır',()=>{
 const rows=[line('a','100',1,true),line('b','200',1),line('c','50')];
 const moved=changeAlternativeGroup(rows,'a',2);assert.equal(moved[0].preferred,true);assert.equal(moved[1].preferred,true);
 const removed=normalizeDefaults(rows.filter(l=>l.uiId!=='a'));assert.equal(removed[0].preferred,true);assert.equal(effectiveGrams(removed),250);
 const required=changeAlternativeGroup(rows,'a',0);assert.equal(required[0].preferred,false);assert.equal(required[1].preferred,true);
});
test('eksik miktar, aynı grup tekrarı ve hatalı varsayılanlar reddedilir',()=>{
 assert.equal(validBlankRecipe([]),false);assert.equal(validBlankRecipe([line('a','0')]),false);
 assert.equal(validBlankRecipe([line('a','10'),line('a','20')]),false);
 assert.equal(validBlankRecipe([line('a','10',1),line('b','20',1)]),false);
 assert.equal(validBlankRecipe([line('a','10',1,true),line('b','20',1,true)]),false);
 assert.equal(validBlankRecipe([line('a','10'),line('a','20',1,true)]),true);
});
