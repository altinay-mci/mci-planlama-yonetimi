import assert from 'node:assert/strict';
import {mkdtemp,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {offlineCache} from '../apps/api/dist/offline-cache.js';

const original=process.cwd(),folder=await mkdtemp(join(tmpdir(),'mci-clean-start-'));
const oldEnabled=process.env.MCI_PORTAL_ENABLED,oldSecret=process.env.MCI_PORTAL_SECRET,oldFetch=globalThis.fetch;
let bridgeCalls=0;
try{
 process.chdir(folder);process.env.MCI_PORTAL_ENABLED='true';process.env.MCI_PORTAL_SECRET='test-only-'.repeat(5);
 globalThis.fetch=async()=>{bridgeCalls++;return new Response(JSON.stringify({message:'Connection not configured'}),{status:409,headers:{'Content-Type':'application/json'}})};
 for(const path of ['/api/health','/api/metadata','/api/offline/mode','/']){
  let next=false;const response={status(){throw Error('Local route must not be blocked')},json(){throw Error('Unexpected response')}};
  await offlineCache()({method:'GET',originalUrl:path,headers:{'x-pilot-role':'planlama'}},response,()=>{next=true});
  assert.equal(next,true,path);assert.equal(bridgeCalls,0,path+' must not query Mikro bridge');
 }
 let status=0,next=false;
 const response={status(code){status=code;return this},json(){return this}};
 await offlineCache()({method:'GET',originalUrl:'/api/planning',headers:{'x-pilot-role':'planlama'}},response,()=>{next=true});
 assert.equal(bridgeCalls,1);assert.equal(status,503);assert.equal(next,false);
 console.log('PASS 4 local routes without Mikro; cached planning route still fails closed when unconfigured.');
}finally{
 process.chdir(original);globalThis.fetch=oldFetch;
 if(oldEnabled===undefined)delete process.env.MCI_PORTAL_ENABLED;else process.env.MCI_PORTAL_ENABLED=oldEnabled;
 if(oldSecret===undefined)delete process.env.MCI_PORTAL_SECRET;else process.env.MCI_PORTAL_SECRET=oldSecret;
 // Only the fresh, empty directory created by this test may be removed.
 assert.equal(resolve(folder).startsWith(resolve(tmpdir())+ '\\')||resolve(folder).startsWith(resolve(tmpdir())+'/'),true);
 await rmdir(folder);
}
