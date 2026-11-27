import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {createPortalAuth,verifyPortalIdentity} from '../apps/api/dist/portal-auth.js';
const secret='test-only-portal-signing-key-32-characters';
const base={userId:'11111111-1111-4111-8111-111111111111',username:'test',displayName:'Test',department:'planlama',requestedRole:'planlama',method:'GET',path:'/api/products',time:Math.floor(Date.now()/1000),bodyHash:createHash('sha256').update('').digest('hex')};
function sign(data){const payload=Buffer.from(JSON.stringify(data)).toString('base64');return [payload,createHmac('sha256',secret).update(payload).digest('hex')];}
test('signature binds identity, route, method, body and expiration',()=>{
 const [p,s]=sign(base);assert.ok(verifyPortalIdentity(p,s,'GET',base.path,Buffer.alloc(0),secret));
 for(const args of [[p,'0'.repeat(64),'GET',base.path,Buffer.alloc(0),secret],[p,s,'POST',base.path,Buffer.alloc(0),secret],[p,s,'GET','/api/auth/users',Buffer.alloc(0),secret],[p,s,'GET',base.path,Buffer.from('{}'),secret],[p,s,'GET',base.path,Buffer.alloc(0),'wrong-key']])assert.equal(verifyPortalIdentity(...args),null);
 for(const override of [{time:base.time-120},{department:'bayi'},{userId:''}]){const [p,s]=sign({...base,...override});assert.equal(verifyPortalIdentity(p,s,'GET',base.path,Buffer.alloc(0),secret),null);}
});
function request(department,path,method='GET',requestedRole='planlama',body=undefined){
 process.env.MCI_PORTAL_SECRET=secret;const raw=body?Buffer.from(JSON.stringify(body)):Buffer.alloc(0);
 const [p,s]=sign({...base,department,path,method,requestedRole,bodyHash:createHash('sha256').update(raw).digest('hex')});
 const req={headers:{'x-mci-identity':p,'x-mci-signature':s,'x-lan-user':'forged','x-pilot-role':'arge'},get(name){return this.headers[name]},method,path,originalUrl:path,rawBody:raw,body};
 const res={code:200,setHeader(){},status(code){this.code=code;return this},json(body){this.body=body;return this},sendStatus(code){this.code=code;return this}};let next=false;
 createPortalAuth().middleware(req,res,()=>{next=true});return {req,res,next};
}
test('operations retains sales access without production mutation rights',()=>{
 assert.equal(request('satis','/api/planning').next,true);
 assert.equal(request('satis','/api/planning/calculate','POST','planlama',{}).res.code,403);
 assert.equal(request('satis','/api/products').res.code,403);
 assert.equal(request('satis','/api/planning','GET','arge').res.code,403);
});
test('shared portal blocks local account management for administrators too',()=>{
 for(const dept of ['yonetim','planlama','satis']){
  for(const path of ['/api/auth/users','/api/auth/login','/api/auth/password','/__lan/login'])assert.equal(request(dept,path).res.code,403);
  const session=request(dept,'/api/auth/session');assert.equal(session.res.body.username,'test');assert.equal(session.res.body.department,dept);
 }
});
test('validated portal identity replaces client supplied role/user headers',()=>{
 const result=request('planlama','/api/products');assert.equal(result.next,true);assert.equal(result.req.headers['x-lan-user'],'test');assert.equal(result.req.headers['x-pilot-role'],'planlama');assert.equal(result.req.headers['x-mci-user-id'],base.userId);
 assert.equal(request('yonetim','/api/products','GET','arge').next,true);
});
test('portal allows previews but never starts a Mikro workflow',()=>{
 for(const dept of ['yonetim','planlama']){
  for(const path of ['/api/planning/requests/context','/api/planning/requests/workflow-preview'])assert.equal(request(dept,path,'POST','planlama',{}).next,true);
  for(const path of ['/api/planning/requests/workflow-start','/api/planning/requests/workflow-resume','/api/planning/requests/confirm'])assert.equal(request(dept,path,'POST','planlama',{}).res.code,403);
 }
 assert.equal(request('satis','/api/planning/requests/workflow-preview','POST','planlama',{}).res.code,403);
});
test('test transfer flag opens workflow only for planning and management',()=>{
 process.env.MCI_PLANNING_TEST_TRANSFER='true';
 try{
  for(const dept of ['yonetim','planlama']){
   assert.equal(request(dept,'/api/planning/requests/workflow-start','POST','planlama',{}).next,true);
   assert.equal(request(dept,'/api/planning/requests/confirm','POST','planlama',{}).res.code,403);
  }
  assert.equal(request('satis','/api/planning/requests/workflow-start','POST','planlama',{}).res.code,403);
 }finally{delete process.env.MCI_PLANNING_TEST_TRANSFER;}
});

test('recovery admits only planning and management POST routes, without opening other writes',()=>{
 for(const path of ['/api/planning/jobs/recovery-preview','/api/planning/jobs/recovery-confirm']){
  for(const dept of ['yonetim','planlama'])assert.equal(request(dept,path,'POST','planlama',{}).next,true);
  assert.equal(request('satis',path,'POST','planlama',{}).res.code,403);
  assert.equal(request('planlama',path,'PUT','planlama',{}).res.code,403);
  assert.equal(request('planlama',path,'POST','arge',{}).res.code,403);
 }
 assert.equal(request('planlama','/api/planning/jobs/confirm','POST','planlama',{}).res.code,403);
});
