import 'reflect-metadata';
import {createServer} from 'node:http';
import {z} from 'zod';
import {verifyPortalIdentity} from './portal-auth.js';
import {MikroApiService} from './mikro-api.service.js';
import {PlanningService} from './planning.service.js';
import {PlanningProgressService} from './planning-progress.service.js';
import {sharedMikroStatus} from './shared-mikro.js';

// Isolated order-tracking host: no database, background writers or mutation routes.
if(process.env.MCI_PORTAL_ENABLED!=='true'||process.env.MCI_PLANNING_TEST_TRANSFER==='true')throw new Error('Read-only shared bridge required.');
const secret=process.env.MCI_PORTAL_SECRET;
if(!secret||secret.length<32)throw new Error('Portal secret required.');
const mikro=new MikroApiService(),service=new PlanningService(mikro),progress=new PlanningProgressService(mikro);
const query=z.object({series:z.string().max(30),sequence:z.coerce.number().int().positive(),customer:z.string().min(1).max(100),firm:z.coerce.number().int().min(0),branch:z.coerce.number().int().min(0),kind:z.coerce.number().int().min(0),year:z.coerce.number().int().min(2000).max(2100),job:z.string().max(100).optional(),code:z.string().max(100).optional()}).strict();
createServer(async(req,res)=>{
 const send=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??''))return send(403,{message:'Loopback required.'});
 const url=new URL(req.url??'/','http://127.0.0.1');
 if(req.method!=='GET'||url.pathname!=='/api/planning/order-tracking')return send(404,{message:'Read-only endpoint.'});
 const identity=verifyPortalIdentity(req.headers['x-mci-identity'] as string,req.headers['x-mci-signature'] as string,'GET',req.url!,Buffer.alloc(0),secret);
 if(!identity)return send(401,{message:'Signed identity required.'});
 const p=query.safeParse(Object.fromEntries(url.searchParams));
 if(!p.success||(p.data.job===undefined)!==(p.data.code===undefined))return send(400,{message:'Sipariş takip isteği geçersiz.'});
 try{
  const policy=await sharedMikroStatus();
  if(policy.target.mode!=='ProductionReadOnly'||policy.transferEnabled||!policy.readOnly||policy.target.firmNo!==p.data.firm||policy.target.branchNo!==p.data.branch)throw new Error('Read target mismatch.');
  const data:any=await service.tracking(p.data.series,p.data.sequence,p.data.customer,'planlama',p.data);
  if(!p.data.job)return send(200,data);
  if(!data.lines?.some((l:any)=>l.jobs.some((j:any)=>j.job===p.data.job&&j.code===p.data.code)))return send(400,{message:'İş emri ürünle eşleşmedi.'});
  const detail=await progress.read(p.data.code!,'planlama',p.data.job);
  return send(200,{readAt:detail.readAt,jobs:detail.jobs.map(j=>({job:j.job,progress:j.progress,operations:j.operations.map((o:any)=>({phase:o.phase,name:o.operationName||o.operation,planned:o.planned,completed:o.completed,remaining:o.remaining,defective:o.defective,status:o.status,mismatch:o.mismatch})),unmatched:j.unmatched.length}))});
 }catch(error){console.error('Tracking read failed:',error instanceof Error?error.message:'unknown');return send(503,{message:'Stok ve üretim bilgileri alınamadı.'});}
}).listen(Number(process.env.API_PORT??3494),'127.0.0.1',()=>console.log('Read-only order tracking listening on loopback.'));
