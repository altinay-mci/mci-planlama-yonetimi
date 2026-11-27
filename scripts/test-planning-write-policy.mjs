import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localPlanningPolicy,validateApiTarget,validateSqlTarget,validateTarget,requireOperation,operationNames,operationForMethod,requireReadQuery} from '../apps/api/dist/planning-write-policy.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {RequestJobSqlService} from '../apps/api/dist/request-job-sql.service.js';
import {ReceiptSqlService} from '../apps/api/dist/receipt-sql.service.js';
import {ProductionWorkflowService} from '../apps/api/dist/production-workflow.service.js';
const target={mode:'Test',firmCode:'SBACNC_TEST',database:'MikroDesktop_SBACNC_TEST',apiOrigin:'http://127.0.0.1:8094',sqlServer:'localhost',year:2026,firmNo:0,branchNo:0};
test('read API cannot bypass write restrictions or replace login target',()=>{
 requireReadQuery({SQLSorgu:'SELECT DB_NAME() AS databaseName'});
 for(const sql of ['SELECT 1; DELETE FROM dbo.STOKLAR','SELECT * INTO t FROM dbo.STOKLAR','SELECT 1 EXEC p','UPDATE t SET n=1','SELECT * FROM OPENQUERY(s,q)'])assert.throws(()=>requireReadQuery({SQLSorgu:sql}));
 assert.throws(()=>requireReadQuery({SQLSorgu:'SELECT 1',Mikro:{FirmaKodu:'OTHER'}}));
});
test('explicit target and permissions fail closed; test lock cannot be disabled',()=>{
 process.env.MCI_PLANNING_TARGET=JSON.stringify(target);process.env.MCI_PLANNING_OPERATIONS='';
 const policy=localPlanningPolicy();validateTarget(target);
 for(const operation of operationNames)assert.throws(()=>requireOperation(policy,operation),/kapalı/);
 for(const [field,value] of Object.entries({mode:'Production',firmCode:'OTHER',database:'OTHER',apiOrigin:'http://user:password@localhost',sqlServer:'',year:undefined,firmNo:-1,branchNo:undefined}))assert.throws(()=>validateTarget({...target,[field]:value}));
 validateApiTarget(target,{...target,baseUrl:target.apiOrigin});validateSqlTarget(target,{server:target.sqlServer,database:target.database});
 assert.throws(()=>validateApiTarget(target,{...target,baseUrl:'http://other.invalid'}));
 assert.throws(()=>validateSqlTarget(target,{server:'other.invalid',database:target.database}));
 assert.throws(()=>validateSqlTarget(target,{server:target.sqlServer,database:'OTHER'}));
 for(const operation of operationNames){process.env.MCI_PLANNING_OPERATIONS=operation;const p=localPlanningPolicy();requireOperation(p,operation);for(const other of operationNames.filter(n=>n!==operation))assert.throws(()=>requireOperation(p,other));}
 process.env.MCI_PLANNING_OPERATIONS='Unknown';assert.throws(localPlanningPolicy);
 delete process.env.MCI_PLANNING_TARGET;assert.throws(localPlanningPolicy);
});
test('generic write API cannot bypass operation-specific permission',()=>{
 assert.equal(operationForMethod('KayitKaydetV2',{Tablo:[{No:'60',KayitTipi:'2'}]}),'WorkOrderDelete');
 assert.equal(operationForMethod('KayitKaydetV2',{Tablo:[{No:'60',KayitTipi:'1'}]}),'WorkOrderUpdate');
 assert.equal(operationForMethod('KayitKaydetV2',{Tablo:[{No:'59',KayitTipi:'1'}]}),'OperationCorrection');
 assert.equal(operationForMethod('OperasyonTamamlamaFisKaydetV2'),'OperationReport');
 assert.throws(()=>operationForMethod('Unknown'));assert.throws(()=>operationForMethod('KayitKaydetV2',{}));
});
test('all SQL mutation entrypoints and workflow reject before tickets, SQL or network',async()=>{
 let checked=[];const mikro={requireWrites:async(_role,...ops)=>{checked.push(...ops);requireOperation({target,operations:{}},ops[0]);}};
 const service=new RequestJobSqlService(mikro);
 for(const [method,operation] of Object.entries({centerChangeConfirm:'WorkOrderUpdate',planChangeConfirm:'WorkOrderUpdate',deleteConfirm:'WorkOrderDelete',reopenConfirm:'WorkOrderUpdate',activationConfirm:'WorkOrderActivate',runConfirm:'WorkOrderCreate'})){
  await assert.rejects(service[method]('invalid','planlama'),/kapalı/);assert.equal(checked.at(-1),operation);
 }
 await assert.rejects(new ReceiptSqlService(mikro).confirm('invalid','planlama'),/OperationCorrection/);
 await assert.rejects(new ProductionWorkflowService({}, {}, mikro).start('invalid','planlama'),/ProductionRequest/);
 assert.deepEqual(checked.slice(-3),['ProductionRequest','WorkOrderCreate','WorkOrderActivate']);
});
test('role cannot be bypassed by granting every write flag',async()=>{
 process.env.MCI_PLANNING_TARGET=JSON.stringify(target);process.env.MCI_PLANNING_OPERATIONS=operationNames.join(',');
 const service=new MikroApiService();await assert.rejects(service.requireWrites('depo','WorkOrderCreate'),/Planlama/);
});
import {validateReadTarget} from '../apps/api/dist/planning-write-policy.js';
test('production tracking read grant never grants production writes',()=>{
 const policy={target:{...target,mode:'ProductionReadOnly',firmCode:'SBACNC',database:'MikroDesktop_SBACNC'},operations:Object.fromEntries(operationNames.map(n=>[n,false]))};
 validateReadTarget(policy);
 for(const operation of operationNames){assert.throws(()=>requireOperation(policy,operation));assert.throws(()=>validateReadTarget({...policy,operations:{...policy.operations,[operation]:true}}));}
 assert.throws(()=>validateReadTarget({...policy,target:{...policy.target,database:'MikroDesktop_SBACNC_TEST'}}));
});
