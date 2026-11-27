import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';
import {sharedMikroSession} from '../apps/api/dist/shared-mikro.js';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {PlanningJobsService} from '../apps/api/dist/planning-jobs.service.js';
test('shared connection signs requests, never exposes credentials and refuses write methods',async()=>{
 process.env.MCI_PORTAL_SECRET='test-secret-longer-than-thirty-two-characters';process.env.MCI_MAIN_ORIGIN='http://127.0.0.1:5091';
 const original=global.fetch;let reads=0;global.fetch=async(url,options)=>{
  const path=new URL(url).pathname,body=JSON.parse(options.body);assert.equal(options.headers['X-Mci-Bridge'],createHmac('sha256',process.env.MCI_PORTAL_SECRET).update('planning-read\n'+options.headers['X-Mci-Time']+'\n'+path+'\n'+options.body).digest('hex'));
  assert.ok(!options.body.includes('password')&&!options.body.includes('ApiKey'));
  if(path.endsWith('/status'))return Response.json({target:{mode:'Test',firmCode:'SBACNC_TEST',database:'MikroDesktop_SBACNC_TEST',apiOrigin:'http://127.0.0.1:8094',sqlServer:'localhost',year:2026,firmNo:0,branchNo:0},operations:{},settings:{revision:7}});
  reads++;assert.equal(body.revision,7);return Response.json({result:[{IsError:false,StatusCode:200,Data:[{SQLResult1:[{databaseName:'MikroDesktop_SBACNC_TEST'}]}]}]});
 };
 try{await sharedMikroSession(7,async c=>{await assert.rejects(c.call('StokKaydetV2',{}),/yazma/);await c.read('SELECT 1');});assert.equal(reads,2);await assert.rejects(sharedMikroSession(6,async()=>{}),/değişti/);}finally{global.fetch=original;}
});

test('stock dispatch requires a recovery scope, OperationReport and unchanged revision',async()=>{
 process.env.MCI_PORTAL_SECRET='test-secret-longer-than-thirty-two-characters';process.env.MCI_MAIN_ORIGIN='http://127.0.0.1:5091';
 const original=global.fetch;let allowed=true,revision=7,writes=0;
 global.fetch=async(url,options)=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/status'))return Response.json({target:{mode:'Test',firmCode:'SBACNC_TEST',database:'MikroDesktop_SBACNC_TEST',apiOrigin:'http://127.0.0.1:8094',sqlServer:'localhost',year:2026,firmNo:0,branchNo:0},operations:{OperationReport:allowed},settings:{revision}});
  if(path.endsWith('/recovery-stock')){writes++;assert.equal(JSON.parse(options.body).recoveryId,'11111111-1111-4111-8111-111111111111');return Response.json({result:[{IsError:false,StatusCode:200}]});}
  return Response.json({result:[{IsError:false,StatusCode:200,Data:[{SQLResult1:[{databaseName:'MikroDesktop_SBACNC_TEST'}]}]}]});
 };
 try{
  await sharedMikroSession(7,async c=>{await assert.rejects(c.call('DahiliStokHareketKaydetV2',{}),/yazma/)});
  const id='11111111-1111-4111-8111-111111111111';
  await sharedMikroSession(7,async c=>{await c.call('DahiliStokHareketKaydetV2',{});await assert.rejects(c.call('KayitKaydetV2',{}),/yazma/);allowed=false;await assert.rejects(c.call('DahiliStokHareketKaydetV2',{}));allowed=true;revision=8;await assert.rejects(c.call('DahiliStokHareketKaydetV2',{}),/değişti/);},id);
  assert.equal(writes,1);
 }finally{global.fetch=original;}
});

test('recovery service rejects disabled OperationReport and wrong role before reading tickets or stock',async()=>{
 const original=global.fetch,portal=process.env.MCI_PORTAL_ENABLED;process.env.MCI_PORTAL_ENABLED='true';let requests=0;
 global.fetch=async(url)=>{requests++;assert.ok(new URL(url).pathname.endsWith('/status'));return Response.json({target:{mode:'Test',firmCode:'SBACNC_TEST',database:'MikroDesktop_SBACNC_TEST',apiOrigin:'http://127.0.0.1:8094',sqlServer:'localhost',year:2026,firmNo:0,branchNo:0},operations:{OperationReport:false},settings:{revision:7}});};
 try{const service=new PlanningJobsService(new MikroApiService(),{});for(const role of ['arge','planlama']){await assert.rejects(service.recoveryPreview('11111111-1111-4111-8111-111111111111',role));await assert.rejects(service.recoveryConfirm('11111111-1111-4111-8111-111111111111','0'.repeat(64),role));}assert.equal(requests,2);}finally{global.fetch=original;if(portal===undefined)delete process.env.MCI_PORTAL_ENABLED;else process.env.MCI_PORTAL_ENABLED=portal;}
});
