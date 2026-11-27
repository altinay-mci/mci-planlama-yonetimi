import {test} from 'node:test';import assert from 'node:assert/strict';import {ProductionWorkflowService} from '../apps/api/dist/production-workflow.service.js';
test('SQL preflight failure occurs before a request is created',async()=>{
 process.env.MCI_PORTAL_ENABLED='true';let writes=0;
 const service=new ProductionWorkflowService({confirm:async()=>writes++},{checkTransferConnection:async()=>{throw Error('SQL unavailable')}},{requireWrites:async()=>{},status:async()=>({transferEnabled:true})});
 await assert.rejects(service.start('00000000-0000-0000-0000-000000000000','planlama'),/SQL unavailable/);assert.equal(writes,0);
});
test('shared workflow cannot start when transfer is disabled',async()=>{
 process.env.MCI_PORTAL_ENABLED='true';let preflight=false;
 const service=new ProductionWorkflowService({}, {checkTransferConnection:async()=>{preflight=true}},{requireWrites:async()=>{},status:async()=>({transferEnabled:false})});
 await assert.rejects(service.start('00000000-0000-0000-0000-000000000000','planlama'),/açık değil/);assert.equal(preflight,false);
});
