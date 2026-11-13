import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const requireApi=createRequire(resolve('apps/api/package.json'));
const ExcelJS=requireApi('exceljs');
const base='http://127.0.0.1:3100/api';
const get=async(path)=>{const r=await fetch(base+path);assert.equal(r.status,200,path);return r.json();};
const health=await get('/health');
assert.equal(health.status,'ok');assert.match(health.edition,/Express/);assert.equal(health.mode,'local-pilot');
console.log('PASS HTTP health ve gercek SQL baglantisi');
const metadata=await get('/metadata');assert.equal(metadata.pilotLocal,true);assert.ok(metadata.schemes.length>=6);
const m=metadata.schemes.find(s=>s.active&&s.config.threadSystem==='M');assert.ok(m);
const group={schemeId:m.id,kind:'standard',selections:{series:['6'],flute:['6'],coating:['0'],form:['2'],blank:['1'],tolerance:['04']},diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
const preview=await fetch(base+'/generation/preview',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},body:JSON.stringify({groups:[group]})});
assert.equal(preview.status,201);const candidate=await preview.json();assert.equal(candidate.items[0].baseCode,'180667021040012');
console.log('PASS HTTP Planlama onizleme (kayit yapilmadi)');
const multi={...group,selections:{...group.selections,flute:['4','5','6','7','8'],form:['2','3','5'],tolerance:['04','08'],coating:['0','1']},diameters:['M20','M22']};
const multiResponse=await fetch(base+'/generation/preview',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},body:JSON.stringify({groups:[multi]})});
assert.equal(multiResponse.status,201);const multiBody=await multiResponse.json();const selectedForms=['2','3','5'];const selectedFlutes=['4','5','6','7','8'];const pairs=selectedFlutes.reduce((n,f)=>n+selectedForms.filter(form=>!m.config.formCompatibility||m.config.formCompatibility[f]?.includes(form)).length,0);assert.equal(multiBody.total,pairs*2*2*2);
for(const item of multiBody.items)assert.ok(!m.config.formCompatibility||m.config.formCompatibility[item.features.flute]?.includes(item.features.form));
console.log('PASS HTTP coklu kanal/form/tolerans: aktif algoritma kurallarina uygun onizleme, kayit yok');
const denied=await fetch(base+'/generation/preview',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'arge'},body:JSON.stringify({groups:[group]})});assert.equal(denied.status,403);
const invalid=await fetch(base+'/generation/preview',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},body:JSON.stringify({groups:[],unexpected:true})});assert.equal(invalid.status,400);
assert.equal((await fetch(base+'/products?limit=-1')).status,400);
assert.equal((await fetch(base+'/products/not-a-uuid')).status,400);
console.log('PASS HTTP rol ve girdi kontrolleri');
const products=await get('/products?kind=standard&active=active&incomplete=true&limit=1');assert.ok(Array.isArray(products.items));assert.equal(products.limit,1);
const output=await fetch(base+'/products/export?limit=1');assert.equal(output.status,200);assert.match(output.headers.get('content-type'),/spreadsheetml/);
const book=new ExcelJS.Workbook();await book.xlsx.load(Buffer.from(await output.arrayBuffer()));assert.equal(book.worksheets[0].getRow(1).getCell(1).value,'Üretim Kodu');assert.ok(book.worksheets[0].columnCount>=60);
console.log('PASS HTTP filtre ve gercek XLSX yaniti');
const catalog=await get('/production/references');assert.equal(catalog.operations.length,11);assert.ok(catalog.workCenters.length>=53);assert.equal(catalog.groups.length,17);assert.equal(catalog.localOnly,true);assert.ok(catalog.workCenters.find(c=>c.code==='BT-01').groups.includes('BK01'));console.log('PASS HTTP yerel operasyon/merkez/grup katalogları');
const overview=await get('/production/overview');assert.ok(Array.isArray(overview.counts));
const rules=await get('/production/rules');assert.equal(rules.config.blank.prefixByFlute['4'],'HL');
for(const key of ['5','6','7','8'])assert.equal(rules.config.blank.prefixByFlute[key],'ST');
assert.equal((await fetch(base+'/production/cards?stage=unknown')).status,400);
assert.equal((await fetch(base+'/production/products/not-a-uuid')).status,400);
const postProduction=async(path,body)=>fetch(base+'/production/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},body:JSON.stringify(body)});
assert.equal((await postProduction('derive-preview',{productIds:[]})).status,400);
const routeBody={productId:crypto.randomUUID(),targetId:crypto.randomUUID(),productRevision:1,stage:'finished',revision:0,steps:[{operationCode:'TEST',description:'Test',workCenterCode:'WC',setupSeconds:-1,runSeconds:1}]};
assert.equal((await postProduction('route',routeBody)).status,400);
assert.equal((await postProduction('route',{...routeBody,steps:[{...routeBody.steps[0],setupSeconds:0.5}]})).status,400);
assert.equal((await postProduction('route',{...routeBody,steps:[{...routeBody.steps[0],setupSeconds:0,workCenterType:'invalid'}]})).status,400);
const routeDenied=await fetch(base+'/production/route',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'arge'},body:JSON.stringify({...routeBody,steps:[]})});assert.equal(routeDenied.status,403);
assert.equal((await fetch(base+'/production/products/'+routeBody.productId+'/routes/unknown')).status,400);
console.log('PASS HTTP rota negatif/kesirli sure, asama ve rol dogrulamasi; kayit yok');
const sample=(await get('/products?q=180747131080003&limit=1')).items[0];
if(sample){const r=await postProduction('derive-preview',{productIds:[sample.id]});assert.equal(r.status,201);const body=await r.json();assert.equal(body.blocked,false);assert.equal(body.items[0].semi.code,'7470-31080003');sample.mikroImport?assert.ok(body.items[0].blank.code.startsWith('HL-BL-HSS-M03')):assert.equal(body.items[0].blank.code,'HL-BL-HSS-M03-D376');const scoped=await get('/production/products/'+sample.id);assert.equal(scoped.items.length,1);assert.equal(scoped.items[0].productId,sample.id.toLowerCase());const routeResponse=await fetch(base+'/production/products/'+sample.id+'/routes/finished');assert.equal(routeResponse.status,scoped.items[0].linked?200:409);}
assert.deepEqual(await get('/production/overview'),overview);
console.log('PASS HTTP uretim kurallari, DTO ve kart onizleme; kart/recete kaydi yok');
assert.equal((await get('/health')).productCount,health.productCount);
console.log('HTTP kontrolleri tamamlandi; urun kaydi eklenmedi/degistirilmedi.');

const templateBody={productId:crypto.randomUUID(),stage:'semi',targetId:crypto.randomUUID(),productRevision:1,revision:0,recipeRevision:0,matchKey:'a'.repeat(64),source:{kind:'template',id:crypto.randomUUID(),revision:1}};
assert.equal((await postProduction('template-apply',{...templateBody,stage:'blank'})).status,404);
assert.equal((await fetch(base+'/production/template-apply',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'arge'},body:JSON.stringify(templateBody)})).status,404);
assert.equal((await postProduction('blank-recipe-lines',{blankId:crypto.randomUUID(),revision:0,lines:[]})).status,400);
assert.equal((await postProduction('blank-recipe-lines',{blankId:crypto.randomUUID(),revision:0,lines:[{rawId:crypto.randomUUID(),kg:0.1,alternativeGroup:21,preferred:true}]})).status,400);
console.log('PASS HTTP kaldirilan sablon ucu 404; coklu ham madde DTO; kayit yok');

const sarf=await get('/production/consumables');assert.equal(sarf.total,860);assert.equal(sarf.items.length,50);assert.ok(sarf.items.every(c=>c.category==='Sarf Malzeme'&&c.accountCode.startsWith('157.01.')));assert.equal((await get('/production/consumables?account=157.01.004')).total,461);assert.equal((await fetch(base+'/production/consumables?account=999')).status,400);for(const method of ['GET','POST','DELETE'])assert.equal((await fetch(base+'/production/field-consumables'+(method==='DELETE'?'/'+crypto.randomUUID():''),{method,headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},...(method==='POST'?{body:'{}'}:{})})).status,404);console.log('PASS HTTP sarf katalogu korundu; kapatilan saha sarf uclari 404');

const templateResponse=await fetch(base+'/excel-import/template');assert.equal(templateResponse.status,200);const templateBook=new ExcelJS.Workbook();await templateBook.xlsx.load(Buffer.from(await templateResponse.arrayBuffer()));assert.equal(templateBook.worksheets[0].getCell('A1').value,'Üretim Kodu');assert.equal(templateBook.worksheets[0].columnCount,9);
const source=await get('/products?limit=1');const checkBook=new ExcelJS.Workbook();const checkSheet=checkBook.addWorksheet('Ölçüler');checkSheet.addRow(['Üretim Kodu','L1','L2','Not']);checkSheet.addRow([source.items[0]?.code??'UNKNOWN',null,12.5]);for(let i=0;i<8;i++){const bytes=new Uint8Array(16000);crypto.getRandomValues(bytes);checkSheet.addRow([null,null,null,Buffer.from(bytes).toString('hex')]);}const file=Buffer.from(await checkBook.xlsx.writeBuffer()).toString('base64');assert.ok(file.length>100000);
const previewExcel=async(role,body)=>fetch(base+'/excel-import/preview',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':role},body:JSON.stringify(body)});
assert.equal((await previewExcel('planlama',{file})).status,403);const excelResponse=await previewExcel('arge',{file});assert.equal(excelResponse.status,201);const excelPreview=await excelResponse.json();assert.equal(excelPreview.counts.total,1);assert.match(excelPreview.hash,/^[a-f0-9]{64}$/);assert.equal((await previewExcel('arge',{file:'invalid'})).status,400);
assert.equal((await fetch(base+'/excel-import/apply',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'planlama'},body:JSON.stringify({file,previewHash:excelPreview.hash,requestId:crypto.randomUUID(),fileName:'read-only-check.xlsx'})})).status,403);
assert.equal((await get('/products?batchId='+crypto.randomUUID()+'&limit=1')).total,0);
console.log('PASS HTTP Excel sablonu, >100 KB yukleme onizlemesi, Ar-Ge/Planlama yetkisi, gecersiz dosya ve batch filtresi; kayit yazilmadi');

for(const stage of ['blank','semi']){const catalog=await get('/production/external-cards?stage='+stage);assert.ok(catalog.total>0);assert.ok(['MikroDesktop_SBACNC','MikroDesktop_SBACNC_TEST'].includes(catalog.database));assert.ok(catalog.items.every(c=>c.code&&typeof c.name==='string'&&['MikroDesktop_SBACNC','MikroDesktop_SBACNC_TEST'].includes(c.source.database)));}
assert.equal((await fetch(base+'/production/external-cards?stage=unknown')).status,400);
const specialRows=await get('/products?kind=special&limit=100');let specialPreviewed=false;
for(const p of specialRows.items){const recipe=await get('/production/products/'+p.id);if(recipe.items[0].linked)continue;if(p.mikroImport){assert.match(recipe.items[0].error,/Mikro/);continue}assert.equal(recipe.special,true);assert.equal(recipe.items[0].error,undefined);const body={productId:p.id,productRevision:p.revision,semi:{mode:'new'},blank:{mode:'new'}};const previewResponse=await postProduction('special-preview',body);assert.equal(previewResponse.status,201);const plan=await previewResponse.json();assert.equal(plan.semi.code,p.code+'-YM');assert.equal(plan.blank.code,p.code+'-BL');assert.equal((await fetch(base+'/production/special-create',{method:'POST',headers:{'Content-Type':'application/json','x-pilot-role':'arge'},body:JSON.stringify({...body,previewHash:plan.hash,requestId:crypto.randomUUID()})})).status,403);specialPreviewed=true;break;}
const dateRows=await get('/products?limit=5');assert.ok(dateRows.items.every(p=>Number.isFinite(Date.parse(p.createdAt))&&Number.isFinite(Date.parse(p.updatedAt))));console.log('PASS HTTP Mikro yerel yari mamul/Blank kataloglari, ozel urun onizleme='+specialPreviewed+', Ar-Ge yazma korumasi ve urun tarihleri; kayit yok');

const blankRule=await get('/production/rules');assert.equal(blankRule.config.blank.suffixStyle,'din-code');assert.deepEqual([...blankRule.config.blank.dinSuffixes].sort(),['DIN371','DIN374','DIN376','DIN5156'].sort());const transition=await get('/production/blank-code-transition');assert.ok(transition.counts.total>=190);assert.equal(transition.rows.length,transition.counts.total);assert.ok(transition.rows.some(r=>r.review));console.log('PASS HTTP yeni Blank DIN kurali ve salt okunur eski-yeni kod/recete gecis raporu');

const simpleSarfRoute={...routeBody,steps:[{operationCode:'K',description:'Test',workCenterType:'group',workCenterCode:'K',setupSeconds:0,runSeconds:10,consumables:[{consumableId:crypto.randomUUID(),quantity:1,unitIndex:1}]}]};assert.equal((await postProduction('route',simpleSarfRoute)).status,404);const legacySarfRoute={...simpleSarfRoute,steps:[{...simpleSarfRoute.steps[0],consumables:[{...simpleSarfRoute.steps[0].consumables[0],basis:'output',basisQuantity:1000}]}]};assert.equal((await postProduction('route',legacySarfRoute)).status,400);console.log('PASS HTTP sarf miktar/birim DTO kapasite gerektirmez; kaldirilan kapasite alanlari reddedilir; yazma yok');

const stockRefs=await get('/stock-card/references');assert.ok(['MikroDesktop_SBACNC','MikroDesktop_SBACNC_TEST'].includes(stockRefs.database));assert.ok(stockRefs.groups.length>0);assert.ok(stockRefs.units.includes('ADET'));assert.ok((await get('/metadata')).technicalFields.every(f=>f.key!=='D1'));
const patchStock=async(role,patch)=>fetch(base+'/products/'+crypto.randomUUID(),{method:'PATCH',headers:{'Content-Type':'application/json','x-pilot-role':role},body:JSON.stringify({revision:1,...patch})});assert.equal((await patchStock('arge',{stockCard:{unit1Name:'ADET',mainGroupCode:stockRefs.groups[0].code,sendToWeb:true}})).status,403);assert.equal((await patchStock('arge',{customerGroupCode:'TEST'})).status,403);assert.equal((await patchStock('planlama',{manufacturerCode:'TEST'})).status,403);assert.equal((await patchStock('planlama',{technical:{D1:8.01}})).status,400);assert.equal((await patchStock('arge',{technical:{D1:8.01}})).status,400);console.log('PASS HTTP Planlama stok karti alanlari, Ar-Ge D1/uretici kodu yetkileri ve grup/birim listeleri; yazma yok');
