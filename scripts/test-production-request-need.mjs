import assert from 'node:assert/strict';
import {productionRequestNeed,productionRequestEligibility} from '../apps/api/dist/production-request-need.js';
const item={code:'B',stage:'blank',stock:100,sourceMinimum:500,minimum:20,issues:[]};
const plan={items:[item],rows:[],orders:[],supplies:[],policy:{}};
assert.equal(productionRequestNeed(plan,'B').net,400);
assert.equal(productionRequestNeed({...plan,rows:[{code:'B',demand:200}]},'B').net,600);
assert.equal(productionRequestNeed({...plan,supplies:[{code:'B',quantity:450}]},'B').net,0);
assert.equal(productionRequestNeed({...plan,policy:{blankMinimumStocks:{B:150}}},'B').net,50);
assert.equal(productionRequestNeed({...plan,rows:[{code:'F',stage:'finished',net:30}]},'F').net,30);
assert.equal(productionRequestNeed(plan,'missing'),undefined);
console.log('PASS: Blank requests use same minimum+production demand-stock-incoming formula, including no-order minimum replenishment and local minimum override; finished/semi retain existing rules.');

assert.equal(productionRequestEligibility({stage:'finished',net:0,issues:[]}).manualAllowed,true);
assert.equal(productionRequestEligibility({stage:'semi',net:0,issues:['Eksik reçete']}).manualAllowed,false);
assert.equal(productionRequestEligibility({stage:'raw',net:0,issues:[]}).manualAllowed,false);
assert.equal(productionRequestEligibility({stage:'finished',net:NaN,issues:[]}).manualAllowed,false);
assert.equal(productionRequestNeed({items:[{code:'N',stage:'finished',issues:[],minimum:0}],rows:[]},'N').net,0);
console.log('PASS: ihtiyaçsız üretim açık onay gerektirir; eksik ürün, geçersiz ihtiyaç ve veri sorunları geçilemez.');
