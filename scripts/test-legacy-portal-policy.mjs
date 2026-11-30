import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSharedStatus} from '../apps/api/dist/shared-mikro.js';
const target={mode:'Test',firmCode:'SBACNC_TEST',database:'MikroDesktop_SBACNC_TEST',apiOrigin:'http://127.0.0.1:8094',sqlServer:'localhost',year:2026,firmNo:0,branchNo:0};
const legacy={shared:true,mode:'shared',transferEnabled:true,settings:{firmCode:'SBACNC_TEST',year:2026,firmNo:0,branchNo:0}};
test('legacy bridge requires an explicit matching test target and narrows write permissions',()=>{
 delete process.env.MCI_PLANNING_TARGET;assert.throws(()=>normalizeSharedStatus(legacy));
 process.env.MCI_PLANNING_TARGET=JSON.stringify(target);process.env.MCI_PLANNING_OPERATIONS='ProductionRequest,WorkOrderCreate,WorkOrderActivate,OperationReport,MasterDataWrite';process.env.MCI_PLANNING_TEST_TRANSFER='true';
 const result=normalizeSharedStatus(legacy);assert.equal(result.target.database,'MikroDesktop_SBACNC_TEST');assert.equal(result.operations.WorkOrderCreate,true);assert.equal(result.operations.OperationReport,false);assert.equal(result.operations.MasterDataWrite,false);
 for(const patch of [{firmCode:'SBACNC'},{year:2025},{firmNo:1},{branchNo:1}])assert.throws(()=>normalizeSharedStatus({...legacy,settings:{...legacy.settings,...patch}}));
 assert.equal(normalizeSharedStatus({...legacy,transferEnabled:false}).operations.WorkOrderCreate,false);
 process.env.MCI_PLANNING_TEST_TRANSFER='false';assert.equal(normalizeSharedStatus(legacy).operations.WorkOrderActivate,false);
 assert.throws(()=>normalizeSharedStatus({...legacy,target}));
});
