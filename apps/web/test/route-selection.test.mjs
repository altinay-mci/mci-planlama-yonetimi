import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesRouteContext,selectOperation,selectLocationType,validRouteStep,operationRouteLocation} from '../src/route-selection.ts';
const refs={operations:[{code:'K',name:'Blank İşleme',groups:[]},{code:'FG',name:'Kanal Açma',groups:[]}],workCenters:[{code:'BT-01',name:'İşleme',groups:['K']}],groups:[{code:'K',name:'İşleme grubu',groups:[]}]};
const step={operationCode:'K',description:'Blank İşleme',workCenterType:'center',workCenterCode:'BT-01',setupSeconds:60,runSeconds:10};
test('operasyon detayı yeri belirler, farklı ürünlerin reçete sürelerini korur',()=>{
 const details=[{id:'detail-1',operationCode:'K',label:'İşleme',line:0,workCenterType:'group',workCenterCode:'K',priority:1,minQuantity:0,maxQuantity:0}];
 for(const runSeconds of [10,80]){const selected=operationRouteLocation({...step,runSeconds},{...refs,locationDetails:details},500);assert.equal(selected.issue,undefined);assert.equal(selected.step.workCenterType,'group');assert.equal(selected.step.workCenterCode,'K');assert.equal(selected.step.runSeconds,runSeconds);assert.equal(selected.step.setupSeconds,60);}
 assert.match(operationRouteLocation(step,{...refs,locationDetails:[]},500).issue,/tanımlı değil/);
 assert.equal(selectOperation({...step,operationDetailId:'detail-1'},'FG',refs.operations).operationDetailId,undefined);
});
test('başka mamulün veya önceki aşamanın rotası gösterim/kayıt hedefi olamaz',()=>{
 const route={productId:'BF-ID',stage:'finished'};
 assert.equal(matchesRouteContext(route,'bf-id','finished'),true);
 assert.equal(matchesRouteContext(route,'TIN-ID','finished'),false);
 assert.equal(matchesRouteContext(route,'BF-ID','semi'),false);
 assert.equal(matchesRouteContext(null,'BF-ID','finished'),false);
});
test('operasyon seçimi açıklamayı doldurur, kullanıcı açıklamasını korur',()=>{
 assert.equal(selectOperation(step,'FG',refs.operations).description,'Kanal Açma');
 assert.equal(selectOperation({...step,description:'Özel açıklama'},'FG',refs.operations).description,'Özel açıklama');
});
test('merkezden gruba geçiş eski seçimi temizler; grup ve merkez ayrıdır',()=>{
 const changed=selectLocationType(step,'group');assert.equal(changed.workCenterCode,'');assert.equal(validRouteStep(changed,refs),false);
 assert.equal(validRouteStep({...changed,workCenterCode:'K'},refs),true);
 assert.equal(validRouteStep({...changed,workCenterCode:'BT-01'},refs),false);
 assert.equal(validRouteStep(step,refs),true);
});
test('katalog dışı operasyon, eski kod ve boş süre kaydedilmez',()=>{
 assert.equal(validRouteStep({...step,operationCode:'UNKNOWN'},refs),false);
 assert.equal(validRouteStep({...step,workCenterCode:'LEGACY'},refs),false);
 assert.equal(validRouteStep({...step,runSeconds:NaN},refs),false);
});

test('yalnız kaynakta boş olan merkez açıkça izin verildiğinde korunur',()=>{
 const empty={...step,workCenterCode:''};assert.equal(validRouteStep(empty,refs),false);assert.equal(validRouteStep(empty,refs,true),true);assert.equal(validRouteStep({...empty,workCenterCode:'UNKNOWN'},refs,true),false);assert.equal(validRouteStep({...empty,workCenterType:'group'},refs,true),false);
});
