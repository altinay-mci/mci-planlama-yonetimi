import assert from 'node:assert/strict';
import {PlanningJobsService} from '../apps/api/dist/planning-jobs.service.js';
const calls=[];let status=1,tickets=[];
const client={revision:1,read:async query=>query.includes('sto_birim1_ad')?[{unit:'ADET'}]:query.includes('SELECT is_EmriDurumu')?[{status}]:[],call:async(method,payload)=>{assert.deepEqual(Object.keys(payload.Kayit[0]).sort(),['is_EmriDurumu','is_Guid','is_KapanisTarihi']);calls.push({method,payload});status=2;return {}}};
const mikro={status:async()=>({}),transferSession:async(_role,_revision,work)=>work(client)};
const service=new PlanningJobsService(mikro,{});
service.closeSource=async()=>({record:{is_Guid:'{00000000-0000-4000-8000-000000000001}',is_Kod:'J',is_EmriDurumu:1,is_lastup_date:'2026-11-11T13:37:09.720',is_CheckSum:0},products:[{code:'F',quantity:100,completed:25}],operations:[]});
service.tickets=async()=>tickets;service.save=async value=>{tickets=value};
const preview=await service.closePreview('J',undefined,'planlama');
assert.equal(preview.quantity,25);assert.equal(preview.completion.delta,0);
await service.confirm(preview.id,'planlama');
assert.deepEqual(calls.map(c=>c.method),['KayitKaydetV2']);
assert.equal(calls[0].payload.Kayit[0].is_EmriDurumu,2);
assert.equal(tickets[0].status,'done');
// A rejected close-only attempt may be reviewed again after an unchanged,
// still-active source is read. An uncertain production receipt remains blocked.
tickets[0].status='uncertain';status=1;
await service.closePreview('J',undefined,'planlama');
assert.equal(tickets[0].status,'reconciled-not-closed');
tickets[0].status='uncertain';tickets[0].completion.delta=5;
await assert.rejects(service.closePreview('J',undefined,'planlama'),/belirsiz/);
tickets[0].completion.delta=0;tickets[0].fingerprint='changed';
await assert.rejects(service.closePreview('J',undefined,'planlama'),/belirsiz/);
console.log('PASS: no quantity requested, current production retained, zero new production receipt, matching approval fingerprint and closing confirmation. Mocked Mikro; no ERP records changed.');
