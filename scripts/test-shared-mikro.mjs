import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';
import {sharedMikroSession} from '../apps/api/dist/shared-mikro.js';
test('shared connection signs requests, never exposes credentials and refuses write methods',async()=>{
 process.env.MCI_PORTAL_SECRET='test-secret-longer-than-thirty-two-characters';process.env.MCI_MAIN_ORIGIN='http://127.0.0.1:5091';
 const original=global.fetch;let reads=0;global.fetch=async(url,options)=>{
  const path=new URL(url).pathname,body=JSON.parse(options.body);assert.equal(options.headers['X-Mci-Bridge'],createHmac('sha256',process.env.MCI_PORTAL_SECRET).update('planning-read\n'+options.headers['X-Mci-Time']+'\n'+path+'\n'+options.body).digest('hex'));
  assert.ok(!options.body.includes('password')&&!options.body.includes('ApiKey'));
  if(path.endsWith('/status'))return Response.json({settings:{revision:7}});
  reads++;assert.equal(body.revision,7);return Response.json({result:[{IsError:false,StatusCode:200,Data:[{SQLResult1:[{databaseName:'MikroDesktop_SBACNC_TEST'}]}]}]});
 };
 try{await sharedMikroSession(7,async c=>{await assert.rejects(c.call('StokKaydetV2',{}),/yazma/);await c.read('SELECT 1');});assert.equal(reads,2);await assert.rejects(sharedMikroSession(6,async()=>{}),/değişti/);}finally{global.fetch=original;}
});
