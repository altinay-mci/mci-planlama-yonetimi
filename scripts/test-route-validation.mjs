import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),{createServer}=await import(pathToFileURL(require.resolve('vite')).href),server=await createServer({root:'apps/web',server:{middlewareMode:true},appType:'custom'});
try{const {routeValidationIssues:issues}=await server.ssrLoadModule('/src/route-validation.ts');
 const refs={operations:[{code:'FG',name:'Kanal açma',groups:[]}],workCenters:[{code:'C',groups:[]}],groups:[]},s={operationCode:'FG',description:'Kanal açma',workCenterType:'center',workCenterCode:'C',setupSeconds:5400,runSeconds:120};
 assert.deepEqual(issues([s],refs,1),[]);
 const bad=[s,{...s,setupSeconds:NaN,runSeconds:-1,consumables:[{consumableId:'x',quantity:0,unitIndex:1}]}];const reported=issues(bad,refs,1);assert.equal(reported.length,3);assert(reported.every(i=>i.index===1));assert(reported.some(i=>i.message.includes('Hazırlık')));assert(reported.some(i=>i.message.includes('İşlem')));assert(reported.some(i=>i.message.includes('Sarf')));
 assert(issues([{...s,operationCode:'OLD'}],refs,1).some(i=>i.message.includes('operasyon seçin')));
 assert(issues([{...s,workCenterCode:'MISSING'}],refs,1).some(i=>i.message.includes('İş merkezi')));
 assert.equal(issues([{...s,workCenterCode:''}],refs,1,()=>true).length,0);
 assert(issues([s],{...refs,locationDetails:[]},1).some(i=>i.index===0),'Missing operation-place mapping is attached to its operation');
 assert(issues([s],refs,0).some(i=>i.index===-1));assert(issues([s],refs,1.5).some(i=>i.index===-1));assert(issues([s],refs,1000001).some(i=>i.index===-1));
 console.log('PASS: row-specific operation/place/time/consumable errors, valid imported empty center, missing operation-place links and quantity bounds; valid recipe times unchanged.');
}finally{await server.close()}
