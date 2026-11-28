import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {mikroUserFields,purchasedManufacturerFields} from '../apps/api/dist/mikro-user-fields.js';
import {MikroTransferService} from '../apps/api/dist/mikro-transfer.service.js';
import {ProductEntity,SchemeEntity} from '../apps/api/dist/entities.js';
const require=createRequire(import.meta.url),{seeds,resolveCandidate,coolingOptions}=require('../packages/core/dist/index.js');
const config=seeds.find(s=>s.threadSystem==='M'),scheme={id:'11111111-1111-4111-8111-111111111111',configJson:JSON.stringify(config)};
const candidate=resolveCandidate({...scheme,config},'standard',{series:'8',flute:'4',form:'3',coating:'0',blank:'5',tolerance:'40',diameter:'M02',cooling:'EXTERNAL',direction:'RIGHT'});
assert.deepEqual(purchasedManufacturerFields({procurementType:'purchased'}),{Uretici_Tipi:'İthal Ürün'});assert.deepEqual(purchasedManufacturerFields({}),{});
for(const kind of ['standard','special']){const fields=mikroUserFields({...candidate,kind,procurementType:'purchased',manufacturerCode:''},config,coolingOptions,'Metric');assert.equal(fields.Uretici_Tipi,'İthal Ürün');assert(!Object.hasOwn(fields,'Uretici_Kodu'));}
let details;const p={id:'22222222-2222-4222-8222-222222222222',schemeId:scheme.id,code:'TEST-IMP',kind:'standard',active:true,nameTr:'Test',nameEn:'Test'};
const manager={find:async type=>type===ProductEntity?[{...p,dataJson:JSON.stringify(details)}]:type===SchemeEntity?[scheme]:[]};const service=new MikroTransferService({manager},{});
for(const imported of [false,true])for(const kind of ['standard','special']){p.kind=kind;details={...candidate,stockCard:{unit1Name:'ADET',mainGroupCode:'',sendToWeb:false},procurementType:'purchased',technical:{},...(imported?{mikroImport:{userFields:{Uretici_Tipi:'Eski değer',Uretici_Kodu:'MEVCUT'}},mikroProductionSource:{stock:{sto_kod:p.code,sto_cins:4,sto_birim1_ad:'ADET'},userFields:{Uretici_Kodu:'MEVCUT'}},manufacturerCode:'MEVCUT'}:{})};const model=await service.model({productIds:[p.id],mode:'full'});assert.equal(model.actions.length,1);const a=model.actions[0];assert.equal(a.userFields.Uretici_Tipi,'İthal Ürün');assert.equal(model.errors.length,0);if(!imported)assert(!Object.hasOwn(a.userFields,'Uretici_Kodu'));}
details={...candidate,procurementType:'manufactured',technical:{}};p.kind='standard';const own=await service.model({productIds:[p.id],mode:'cards'});assert(!Object.hasOwn(own.actions[0].userFields,'Uretici_Tipi'));
console.log('PASS: purchased standard/special and existing/new imports force İthal Ürün; manufacturer code is not required or invented; manufactured products unchanged. No Mikro writes.');
