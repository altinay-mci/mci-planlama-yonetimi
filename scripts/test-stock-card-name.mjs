import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {renameStockCard} from '../apps/api/dist/stock-card-name.js';
import {MikroTransferService} from '../apps/api/dist/mikro-transfer.service.js';
import {bindStockAccounting} from '../apps/api/dist/stock-accounting.js';
import {actionDecision,reconcileRows} from '../apps/api/dist/mikro-transfer.model.js';
import {accountingGroups} from './stock-accounting-fixture.mjs';
let card={id:randomUUID(),code:'TEST-YM',stage:'semi',nameTr:'Eski ad',revision:2,active:true,unit:'ADET',dataJson:JSON.stringify({procurementType:'purchased'})},writes=0,audits=[];
const m={findOneBy:async()=>card,save:async()=>{writes++},insert:async(_type,row)=>audits.push(row)};
await assert.rejects(()=>renameStockCard(m,{id:card.id,revision:2,nameTr:'Yeni ad'},'arge'),/Planlama/);assert.equal(writes,0);
await assert.rejects(()=>renameStockCard(m,{id:card.id,revision:1,nameTr:'Yeni ad'},'planlama'),/değişti/);
for(const nameTr of ['',' '.repeat(5),'x'.repeat(128),'satır\nbaşı'])await assert.rejects(()=>renameStockCard(m,{id:card.id,revision:2,nameTr},'planlama'),/127/);
for(const stage of ['semi','blank']){card.stage=stage;const revision=card.revision;await renameStockCard(m,{id:card.id,revision,nameTr:' Yeni '+stage+' '},'planlama');assert.equal(card.nameTr,'Yeni '+stage);assert.equal(card.revision,revision+1);assert.equal(JSON.parse(card.dataJson).manualNames.tr,true);assert.equal(JSON.parse(card.dataJson).procurementType,'purchased');assert.equal(card.code,'TEST-YM')}
assert.equal(audits.length,2);const savedWrites=writes;await renameStockCard(m,{id:card.id,revision:card.revision,nameTr:card.nameTr},'planlama');assert.equal(writes,savedWrites);
card.stage='raw';await assert.rejects(()=>renameStockCard(m,{id:card.id,revision:card.revision,nameTr:'Raw'},'planlama'),/Yarı mamul/);card.stage='semi';
const model=await new MikroTransferService({manager:{findOneBy:async()=>card}},{}).model({productIds:[],mode:'cards',stockCardId:card.id});assert.equal(model.actions[0].allowNameUpdate,true);
const original={sto_Guid:randomUUID(),sto_kod:card.code,sto_isim:'Mikro eski ad',sto_cins:3,sto_birim1_ad:'ADET',sto_birim1_katsayi:1,sto_iptal:false,sto_pasif_fl:false,sto_kisa_ismi:'KORU',sto_uretici_kodu:'ÜRETİCİ'};
const bound=await bindStockAccounting(async sql=>sql.includes('STOK_MUHASEBE_GRUPLARI')?accountingGroups:[original],model.actions);assert.equal(actionDecision(bound.actions[0],[original]),'update');const operations=reconcileRows(bound.actions[0],[original]);assert.equal(operations[0].row.sto_isim,card.nameTr);assert(!Object.hasOwn(operations[0].row,'sto_kisa_ismi'));assert(!Object.hasOwn(operations[0].row,'sto_uretici_kodu'));const after={...original,...operations[0].row};assert.equal(after.sto_kisa_ismi,'KORU');assert.equal(after.sto_uretici_kodu,'ÜRETİCİ');
const mismatch=await bindStockAccounting(async sql=>sql.includes('STOK_MUHASEBE_GRUPLARI')?accountingGroups:[{...original,sto_birim1_ad:'KUTU'}],model.actions);assert.equal(actionDecision(mismatch.actions[0],[{...original,sto_birim1_ad:'KUTU'}]),'conflict');
console.log('PASS: semi/blank rename, planner-only, revision conflict, valid name, metadata/code preservation, audit/idempotency; narrow Mikro name update preserves unrelated fields and rejects a different unit. No real records changed.');
