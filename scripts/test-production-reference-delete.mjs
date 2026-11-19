import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {ProductionReferenceDelete,localReferenceUses} from '../apps/api/dist/production-reference-delete.js';
import {referenceTables} from '../apps/api/dist/production-reference-tables.js';
import {ProductionReference} from '../apps/api/dist/production.entities.js';
const ref=(kind,code,data={})=>({id:randomUUID(),kind,code,name:code,active:true,dataJson:JSON.stringify(data)});
const detailId=randomUUID(),otherId=randomUUID();
assert(localReferenceUses({kind:'group',code:'G'},[ref('center','C',{groups:['G']})],[]).length);
assert(localReferenceUses({kind:'machinegroup',code:'G'},[ref('machine','M',{groups:['G']})],[]).length);
assert(localReferenceUses({kind:'machine',code:'M'},[ref('center','C',{machineCode:'M'})],[]).length);
assert(localReferenceUses({kind:'operation',code:'O'},[ref('operation','O',{localDetails:[{id:detailId}]})],[]).length);
assert(localReferenceUses({kind:'center',code:'C'},[ref('operation','O',{localDetails:[{workCenterType:'center',workCenterCode:'C',label:'D'}]})],[]).length);
for(const kind of ['operation','detail','center','group'])assert(localReferenceUses({kind,code:'X'},[],[{id:'route',stepsJson:JSON.stringify([{operationCode:'X',workCenterType:kind,workCenterCode:'X'}])}]).length);
function fixture(kind='operation',options={}){
 const code='UNUSED',id=detailId,input={kind,code,...(kind==='detail'?{detailId:id}:{})};
 const spec=kind==='detail'?{table:'URETIM_OPERASYON_DETAYLARI',no:'135',prefix:'Opd'}:referenceTables[kind];
 const record=ref(kind==='detail'?'operation':kind,code,kind==='detail'?{localDetails:[{id,label:'D'},{id:otherId,label:'Keep'}]}:{});
 let rows=options.localOnly?[]:[{[spec.prefix+'_Guid']:id,[spec.prefix+'_iptal']:false}];
 let deleted=0,saved=0,calls=0;const audits=[];
 const manager={findOneBy:async()=>structuredClone(record),find:async entity=>entity===ProductionReference?[structuredClone(record)]:[],query:async()=>{},delete:async()=>{deleted++},save:async r=>{saved++;record.dataJson=r.dataJson},insert:async(entity,value)=>audits.push(value)};
 const client={read:async sql=>{if(sql.includes('AS used'))return options.used?[{used:1}]:[];return structuredClone(rows)},call:async(method,payload)=>{calls++;assert.equal(method,'KayitKaydetV2');assert.deepEqual(payload,{Tablo:[{No:spec.no,KayitTipi:'2'}],Kayit:[{[spec.prefix+'_Guid']:id}]});if(!options.reject)rows=[];if(options.timeout||options.reject)throw Error('TIMEOUT')}};
 const mikro={transferSession:async(role,revision,fn)=>fn(client)};
 const service=new ProductionReferenceDelete({manager,transaction:fn=>fn(manager)},mikro);
 return {service,input,record,audits,get stats(){return {deleted,saved,calls}},change:()=>{record.name='Changed'}};
}
for(const kind of [...Object.keys(referenceTables),'detail']){
 const f=fixture(kind),p=await f.service.preview(f.input,'planlama');assert.equal(p.blocked,false);
 await f.service.confirm(p.token,'planlama');assert.equal(f.stats.calls,1);
 assert.equal(f.stats.deleted,kind==='detail'?0:1);assert.equal(f.stats.saved,kind==='detail'?1:0);
 assert.equal(f.audits.length,1);assert.equal(JSON.parse(f.audits[0].detailsJson).before.name,'UNUSED');
 if(kind==='detail'){assert.deepEqual(JSON.parse(f.record.dataJson).localDetails.map(d=>d.id),[otherId]);assert.equal(JSON.parse(JSON.parse(f.audits[0].detailsJson).before.dataJson).localDetails.length,2)}
 await assert.rejects(()=>f.service.confirm(p.token,'planlama'),/geçersiz/);assert.equal(f.stats.calls,1);
}
{
 const f=fixture('operation',{used:true}),p=await f.service.preview(f.input,'planlama');assert.equal(p.blocked,true);assert.equal(p.token,null);assert(p.uses.length);assert.equal(f.stats.calls,0);
}
{
 const f=fixture(),p=await f.service.preview(f.input,'planlama');f.change();await assert.rejects(()=>f.service.confirm(p.token,'planlama'),/değişti/);assert.equal(f.stats.calls,0);assert.equal(f.stats.deleted,0);
}
{
 const f=fixture('operation',{timeout:true}),p=await f.service.preview(f.input,'planlama');await f.service.confirm(p.token,'planlama');assert.equal(f.stats.deleted,1);
}
{
 const f=fixture('operation',{reject:true}),p=await f.service.preview(f.input,'planlama');await assert.rejects(()=>f.service.confirm(p.token,'planlama'),/TIMEOUT/);assert.equal(f.stats.deleted,0);assert.equal(f.audits.length,0);
}
{
 const f=fixture('operation',{localOnly:true}),p=await f.service.preview(f.input,'planlama');await f.service.confirm(p.token,'planlama');assert.equal(f.stats.calls,0);assert.equal(f.stats.deleted,1);
}
{
 const f=fixture();await assert.rejects(()=>f.service.preview(f.input,'arge'),/yetkisi/);await assert.rejects(()=>f.service.confirm(randomUUID(),'planlama'),/geçersiz/);assert.equal(f.stats.calls,0);
}
console.log('PASS: all six kinds, local links/routes/templates, remote usage, stale preview, single-use ticket, timeout readback, failed delete preserves local data, local-only deletion, detail isolation/audit, role guard. No database or real Mikro writes.');
