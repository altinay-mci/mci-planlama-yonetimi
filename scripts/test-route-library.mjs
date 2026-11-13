import assert from 'node:assert/strict';
const get=async query=>{const r=await fetch('http://127.0.0.1:3100/api/production/route-library?'+new URLSearchParams(query));assert.equal(r.status,200);return r.json()};
let total=0;
for(const stage of ['blank','semi','finished']){
 const list=await get({stage});assert(list.total>0);total+=list.total;
 assert(list.items.every(i=>i.stage===stage&&i.steps.length>0));
 const first=list.items[0],partial=first.code.slice(0,-2);
 const search=await get({stage,q:partial});assert(search.total>0);
 assert(search.items.some(i=>i.code===first.code));
 const exact=await get({stage,q:first.code});assert(exact.items.some(i=>i.code===first.code));
}
assert.equal((await get({stage:'all'})).total,total);
assert.equal((await fetch('http://127.0.0.1:3100/api/production/route-library?stage=raw')).status,400);
console.log('PASS: Blank/yarı mamul/mamul kapsamı, dolu operasyonlar, kısmi ve tam kod arama, toplam tutarlılığı ve geçersiz tür. Kaynak rota değiştirilmedi.');
