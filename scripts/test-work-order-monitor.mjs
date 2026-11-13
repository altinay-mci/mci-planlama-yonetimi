import assert from 'node:assert/strict';
const headers={'x-pilot-role':'planlama'};
async function read(path,expected=200){
 for(let n=0;;n++){
  const r=await fetch('http://127.0.0.1:3100/api/planning/'+path,{headers});const data=await r.json();
  if(r.status===409&&n<6){await new Promise(resolve=>setTimeout(resolve,500));continue}
  assert.equal(r.status,expected,JSON.stringify(data));return data;
 }
}
const active=await read('work-orders?status=active');
assert.ok(active.total>0);assert.ok(active.rows.length<=20);assert.ok(active.rows.every(r=>r.status===1));
assert.equal(active.total,Number(active.counts.active));
const second=await read('work-orders?status=active&page=2');
assert.ok(second.rows.every(r=>!active.rows.some(a=>a.job===r.job&&a.code===r.code)));
for(const kind of ['semi','blank','fason','finished']){
 const d=await read('work-orders?status=active&kind='+kind);
 assert.ok(d.rows.every(r=>kind==='finished'?['finished','fason'].includes(r.kind):r.kind===kind));
 console.log(kind+': '+d.total);
 if(kind==='fason')assert.ok(d.rows.every(r=>Array.isArray(r.contractors)));
}
for(const [status,value] of [['planned',0],['closed',2]]){
 const d=await read('work-orders?status='+status);assert.ok(d.rows.every(r=>r.status===value));
 if(d.rows.length){const row=d.rows[0];const detail=await read('progress?'+new URLSearchParams({code:row.code,job:row.job}));assert.equal(detail.jobs.length,1);assert.equal(detail.jobs[0].job,row.job);assert.deepEqual(detail.jobs[0].progress,row.progress)}
}
const row=active.rows[0];
const detail=await read('progress?'+new URLSearchParams({code:row.code,job:row.job}));
assert.equal(detail.jobs.length,1);assert.equal(detail.jobs[0].job,row.job);assert.deepEqual(detail.jobs[0].progress,row.progress);
const searched=await read('work-orders?status=all&q='+encodeURIComponent(row.job));
assert.ok(searched.rows.every(r=>(r.job+' '+r.code+' '+r.productName).includes(row.job)));
const withOrderCode=active.rows.find(r=>r.orderCode?.trim());
if(withOrderCode){const d=await read('work-orders?status=all&q='+encodeURIComponent(withOrderCode.orderCode));assert.ok(d.rows.some(r=>r.code===withOrderCode.code));console.log('Order-code search: '+withOrderCode.orderCode)}
await read('work-orders?status=unknown',400);await read('work-orders?page=0',400);await read('work-orders?from=2026-12-01&to=2026-01-01',400);
const denied=await fetch('http://127.0.0.1:3100/api/planning/work-orders',{headers:{'x-pilot-role':'arge'}});assert.equal(denied.status,403);
console.log('PASS: statuses, type filters, pagination, selected-job detail, matching progress, order-code search, contractors, input validation and role restriction. Read-only; no ERP records changed.');
