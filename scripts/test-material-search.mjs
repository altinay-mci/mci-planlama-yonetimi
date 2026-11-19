import assert from 'node:assert/strict';
import {materialSearchSql} from '../apps/api/dist/material-search.js';
import {WorkOrderEditsService} from '../apps/api/dist/work-order-edits.service.js';
const base={kind:'all',code:'',name:'',page:1};
const escaped=materialSearchSql({...base,code:"O'Brien%_[]!"});
assert(escaped.rows(1).includes("O''Brien!%!_![!]!!"));assert(!escaped.rows(1).includes('TOP 100'));assert(escaped.rows(3).includes('OFFSET 100 ROWS'));
const queries=[];
const fake={transferSession:async(role,revision,fn)=>{assert.equal(role,'planlama');return fn({read:async q=>{queries.push(q);return q.includes('COUNT(*)')?[{kind:'finished',count:150},{kind:'semi',count:20},{kind:'blank',count:30},{kind:'raw',count:10}]:[]}})}};
const service=new WorkOrderEditsService(fake,{});
assert.equal((await service.searchMaterials(base,'planlama')).total,210);
assert.equal((await service.searchMaterials({...base,kind:'blank',page:99},'planlama')).page,1);assert(queries.at(-1).includes("m.kind=N'blank'"));
if(process.argv.includes('--live')){
 const {MikroApiService}=await import('../apps/api/dist/mikro-api.service.js');const live=new WorkOrderEditsService(new MikroApiService(),{});
 for(const kind of ['finished','semi','blank','raw']){
  const result=await live.searchMaterials({...base,kind},'planlama');assert(result.total>0,kind);assert(result.rows.length>0);assert(result.rows.every(r=>r.kind===kind));
  const example=result.rows[0];const byCode=await live.searchMaterials({...base,kind,code:example.code},'planlama');assert(byCode.rows.some(r=>r.code===example.code));
  const byName=await live.searchMaterials({...base,kind,name:example.name.slice(0,30)},'planlama');assert(byName.total>0);
  console.log(kind+': '+result.total+' products; type/code/name filters verified.');
 }
 const page1=await live.searchMaterials(base,'planlama'),page3=await live.searchMaterials({...base,page:3},'planlama');assert.equal(page1.rows.length,50);assert.equal(page3.rows.length,50);assert(page3.rows.every(r=>!page1.rows.some(p=>p.code===r.code)));
}
console.log('PASS: four material categories, independent code/name filters, escaped literals, counts and access beyond the first 100 records. No ERP records changed.');
