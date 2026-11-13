import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from '../apps/web/node_modules/typescript/lib/typescript.js';
const load=async path=>{const source=await fs.readFile(path,'utf8');const js=ts.transpile(source,{module:ts.ModuleKind.ES2022});return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))};
const {normalizePlanningSnapshot,planningNumber}=await load('apps/web/src/planning-snapshot.ts');
const {stageStatuses,linkedCodes,orderPlanCodes}=await load('apps/web/src/order-status.ts');
const legacy=JSON.parse(await fs.readFile('.local/planning/last-read.json','utf8')),before=JSON.stringify(legacy);
assert(legacy.items.some(i=>i.stock===undefined));assert.throws(()=>legacy.items.find(i=>i.stock===undefined).stock.toLocaleString('tr-TR'));
const normalized=normalizePlanningSnapshot(legacy);assert.equal(JSON.stringify(legacy),before);assert.equal(normalized.items.length,legacy.items.length);
const index=new Map(normalized.rows.map(r=>[r.code,r]));
for(const i of normalized.items){assert(Array.isArray(i.bom));assert(Array.isArray(i.issues));assert.doesNotThrow(()=>planningNumber(i.stock));if(index.has(i.code))assert.equal(i.stock,index.get(i.code).stock);else{assert.equal(i.stock,null);assert.equal(planningNumber(i.stock),'—');assert(i.cacheIncomplete)}}
for(const o of normalized.orders){for(const stage of ['finished','semi','blank'])assert.doesNotThrow(()=>stageStatuses(normalized.rows,normalized.items,o,stage));assert.doesNotThrow(()=>linkedCodes(normalized.items,o.code));assert.doesNotThrow(()=>orderPlanCodes(normalized.rows,normalized.items,o))}
assert.equal(normalized.supplies,undefined,'Eksik beklenen girişler boş liste olarak uydurulmamalı.');
assert.equal(planningNumber(0),'0');assert.equal(planningNumber(undefined),'—');assert.equal(planningNumber(NaN),'—');
console.log('PASS: gerçek eski kopya ile eksik stok hatası yeniden üretildi; '+normalized.items.length+' ürün ve '+normalized.orders.length+' sipariş güvenli işlendi; bilinmeyen stok sıfır sayılmadı.');
