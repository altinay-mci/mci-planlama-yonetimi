const {test}=require('node:test');
const assert=require('node:assert/strict');
const {calculateRequirements}=require('../dist/requirements.js');
const {productionRequestEligibility}=require('../dist/production-request-need.js');
const {expandGroups,seeds}=require('../dist/index.js');
const item=(code,stage='finished',extra={})=>({code,name:code,stage,stock:0,minimum:100,unit:'ADET',issues:[],bom:[],...extra});
const order=(id,quantity,due='2026-11-30')=>({id,code:'IMP',number:id,customer:'Test',date:'2026-11-21',due,quantity,remaining:quantity,delivered:0});
test('ithal mamul stoku ve satın alma girişi düşülür; eski BOM ve manuel üretim miktarı alt ihtiyaç oluşturmaz',()=>{
 const result=calculateRequirements({items:[item('IMP','finished',{procurementType:'purchased',stock:20,bom:[{code:'SEMI',quantity:1}]}),item('SEMI','semi')],orders:[order('1',100)],supplies:[{id:'PO1',code:'IMP',quantity:30,due:'2026-11-25',kind:'Satın alma'}],quantities:{IMP:900}});
 const r=result.rows.find(r=>r.code==='IMP');
 assert.equal(r.purchaseNeed,50);assert.equal(r.stockUsed,20);assert.equal(r.incomingUsed,30);assert.equal(r.productionNeed,0);assert.equal(r.proposal,0);assert.equal(r.suggested,0);assert.deepEqual(r.bom,[]);assert.equal(result.rows.some(r=>r.code==='SEMI'),false);
 assert.equal(productionRequestEligibility(r).allowed,false);assert.equal(productionRequestEligibility({...r,net:0}).manualAllowed,false);
});
test('ithal ürün ortak stoku ve satın alma miktarı siparişlere yalnız bir kez paylaştırılır',()=>{
 const r=calculateRequirements({items:[item('IMP','finished',{procurementType:'purchased',stock:40})],orders:[order('late',50,'2026-12-01'),order('early',50)],supplies:[{id:'PO',code:'IMP',quantity:20,due:'2026-11-25',kind:'Satın alma'}]}).rows[0];
 assert.equal(r.purchaseNeed,40);assert.equal(r.allocations.find(a=>a.orderId==='early').net,0);assert.equal(r.allocations.find(a=>a.orderId==='late').net,40);assert.equal(r.stockUsed,40);assert.equal(r.incomingUsed,20);
});
test('stok yeterliyken ithal üründe satın alma ya da iş emri önerilmez; eski üretim girişi satın alma sayılmaz',()=>{
 const enough=calculateRequirements({items:[item('IMP','finished',{procurementType:'purchased',stock:100})],orders:[order('1',20)],supplies:[]}).rows[0];assert.equal(enough.purchaseNeed,0);assert.equal(enough.proposal,0);
 const oldJob=calculateRequirements({items:[item('IMP','finished',{procurementType:'purchased'})],orders:[order('1',20)],supplies:[{id:'job',code:'IMP',quantity:20,due:'2026-11-25',kind:'Açık iş emri'}]}).rows[0];assert.equal(oldJob.purchaseNeed,20);
});
test('tedarik şekli seri, teknik kimlik ve ürün kodunu değiştirmez; eski istemciler kendi üretimimiz olur',()=>{
 const config=seeds.find(s=>s.threadSystem==='M'),scheme={id:'scheme',groupId:'g',name:config.name,version:1,active:true,config,createdAt:''};
 const group={schemeId:scheme.id,kind:'standard',cooling:'EXTERNAL',direction:'RIGHT',diameters:['M02'],selections:{series:['8'],flute:['4'],form:['3'],coating:['0'],blank:['5'],tolerance:['40']}};
 const normal=expandGroups([group],[scheme])[0],purchased=expandGroups([{...group,procurementType:'purchased'}],[scheme])[0];
 assert.equal(normal.procurementType,'manufactured');assert.equal(purchased.procurementType,'purchased');assert.equal(purchased.baseCode,normal.baseCode);assert.equal(purchased.technicalKey,normal.technicalKey);assert.match(purchased.nameTr,/Helicoil/);
 assert.throws(()=>expandGroups([{...group,procurementType:'invalid'}],[scheme]),/Tedarik/);
});
test('kendi üretimimiz ürünlerde mevcut minimum iş emri ve alt ürün hesabı korunur',()=>{
 const result=calculateRequirements({items:[item('IMP','finished',{bom:[{code:'SEMI',quantity:1}]}),item('SEMI','semi')],orders:[order('1',20)],supplies:[]});
 assert.equal(result.rows.find(r=>r.code==='IMP').proposal,100);assert.equal(result.rows.find(r=>r.code==='SEMI').demand,100);assert.equal(result.rows[0].purchaseNeed,undefined);
});
