import {test} from 'node:test';import assert from 'node:assert/strict';import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
test('portal recipe options use shared read connection and escape stock codes',async()=>{
 process.env.MCI_PORTAL_ENABLED='true';const queries=[];const mikro={transferSession:async(role,revision,fn)=>{assert.equal(role,'planlama');return fn({read:async q=>{queries.push(q);return []}})}};
 const service=new RequestJobSqlService(mikro);const result=await service.materialOptions("TEST'CODE",'planlama');assert.deepEqual(result.groups,[]);assert.ok(queries[0].includes("N'TEST''CODE'"));assert.ok(queries.every(q=>q.startsWith('SELECT')));
});
