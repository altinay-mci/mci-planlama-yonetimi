import assert from 'node:assert/strict';
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises';
import {OfflineService} from '../apps/api/dist/offline.service.js';
const mode='.local/offline/mode.json';let original;try{original=await readFile(mode)}catch(e){if(e.code!=='ENOENT')throw e}
let store=new Map(),calls=[],changed=false,uncertain=false;
const mikro={status:async()=>({settings:{firmCode:'SBACNC_TEST',revision:1}})};
const workflow={preview:async p=>{calls.push('preview');return {workflowId:'w',input:p,net:10,minimum:0}},start:async()=>{calls.push('start');return {id:'w',status:'running'}},status:async()=>({status:'done'})};
const edits={preview:async p=>{calls.push('edit-preview');return {token:'token',input:p,before:{completed:changed?9:8,defective:1}}},confirm:async()=>{calls.push('edit-confirm');if(uncertain)throw Error('timeout');return {message:'ok'}}};
const service=new OfflineService(mikro,workflow,edits,{preview:async()=>({ready:true,id:'t',rows:[],errors:[]}),start:async()=>({id:'t'})},{closePreview:async()=>({quantity:changed?9:8}),confirm:async()=>({message:'closed'})});
service.scope=async()=>'scope';service.read=async id=>{if(!store.has(id))throw Object.assign(Error('missing'),{code:'ENOENT'});return structuredClone(store.get(id))};service.save=async r=>store.set(r.id,structuredClone(r));
try{
 await service.setMode(true,'planlama');
 const x={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',kind:'work-order',payload:{code:'TEST',quantity:10}};
 await assert.rejects(service.enqueue(x,'arge'));await service.enqueue(x,'planlama');await service.enqueue(x,'planlama');assert.equal(store.size,1);assert.equal(calls.length,0);
 await assert.rejects(service.prepare(x.id,'planlama'),/Çevrimdışı/);assert.equal(calls.length,0);
 await service.setMode(false,'planlama');await service.prepare(x.id,'planlama');assert.deepEqual(calls,['preview']);await service.confirm(x.id,'planlama');await service.confirm(x.id,'planlama');assert.equal(calls.filter(x=>x==='start').length,1);await service.reconcile(x.id,'planlama');assert.equal(store.get(x.id).status,'done');
 const e={id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',kind:'edit',payload:{kind:'receipt',completed:10,defective:0},baseline:{completed:8,defective:1}};await service.enqueue(e,'planlama');changed=true;await service.prepare(e.id,'planlama');assert.equal(store.get(e.id).status,'conflict');assert(!calls.includes('edit-confirm'));changed=false;await service.prepare(e.id,'planlama');uncertain=true;await service.confirm(e.id,'planlama');assert.equal(store.get(e.id).status,'uncertain');await assert.rejects(service.confirm(e.id,'planlama'));assert.equal(calls.filter(x=>x==='edit-confirm').length,1);
 const c={id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',kind:'close',payload:{job:'J'},baseline:{completed:8}};await service.enqueue(c,'planlama');changed=true;await service.prepare(c.id,'planlama');assert.equal(store.get(c.id).status,'conflict');await service.cancel(c.id,'planlama');assert.equal(store.get(c.id).status,'cancelled');
 const d={id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',kind:'transfer',payload:{productIds:['P'],mode:'full'}};await service.enqueue(d,'planlama');service.scope=async()=>'other';await assert.rejects(service.prepare(d.id,'planlama'),/ayarları taslaktan farklı/);
 console.log('PASS: çevrimdışı gönderim engeli, rol, taslak tekilliği, ayrı kontrol/onay, kaynak çakışması, belirsiz sonuçta tekrar engeli, iptal ve hedef ayrımı. Mikro’ya bağlanılmadı.');
}finally{if(original)await writeFile(mode,original);else await unlink(mode).catch(()=>{})}
