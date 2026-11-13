import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from '../apps/web/node_modules/typescript/lib/typescript.js';
const source=await fs.readFile('apps/web/src/production-workflow-response.ts','utf8');
const js=ts.transpile(source,{module:ts.ModuleKind.ES2022});
const {readProductionWorkflow}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
for(const value of [null,undefined,{}, {message:'Sunucuya ulaşılamadı.'},{status:'running'},{id:'undefined',status:'running'},{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',status:'unknown'}])assert.equal(readProductionWorkflow(value),null);
const valid={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',status:'running'};assert.equal(readProductionWorkflow(valid),valid);
console.log('PASS: boş yanıt ve hata nesnesi işlem olarak kabul edilmez; yalnız geçerli kimlik/durumla izleme yapılır.');
