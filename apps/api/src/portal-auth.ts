import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import type {Request,Response,NextFunction} from 'express';
import {allowedDepartment,departmentNames,departmentRoles,type Department} from './auth-policy.js';

type Identity={userId:string;username:string;displayName:string;department:Department;requestedRole?:string;method:string;path:string;time:number;bodyHash:string};
export function verifyPortalIdentity(payload:string|undefined,signature:string|undefined,method:string,path:string,body:Buffer,secret:string|undefined):Identity|null{
 if(!secret||secret.length<32||!payload||payload.length>8192||!signature||!/^[a-f0-9]{64}$/.test(signature))return null;
 const expected=createHmac('sha256',secret).update(payload).digest();
 if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))return null;
 try{
  const identity=JSON.parse(Buffer.from(payload,'base64').toString('utf8')) as Identity;
  if(!/^[a-f0-9-]{36}$/i.test(identity.userId)||typeof identity.username!=='string'||!identity.username||typeof identity.displayName!=='string'||
     !['yonetim','planlama','satis'].includes(identity.department)||identity.method!==method||identity.path!==path||
     !Number.isFinite(identity.time)||Math.abs(Date.now()/1000-identity.time)>60||identity.bodyHash!==createHash('sha256').update(body).digest('hex'))return null;
  return identity;
 }catch{return null}
}

export function createPortalAuth(){
 const secret=process.env.MCI_PORTAL_SECRET;
 if(!secret||secret.length<32)throw new Error('Planlama portal anahtarı eksik.');
 return {middleware:(req:Request&{rawBody?:Buffer},res:Response,next:NextFunction)=>{
  // Never trust identity/role headers supplied by the browser or a standalone local client.
  const identity=verifyPortalIdentity(req.get('x-mci-identity'),req.get('x-mci-signature'),req.method,req.originalUrl,req.rawBody??Buffer.alloc(0),secret);
  delete req.headers['x-lan-user'];delete req.headers['x-mci-user-id'];delete req.headers['x-pilot-role'];
  res.setHeader('Cache-Control','no-store');
  if(!identity){res.status(401).json({message:'Ana uygulama oturumu gerekli.'});return}
  const path=req.path.replace(/\/$/,'')||'/';
  const roles=departmentRoles(identity.department);
  if(path==='/api/auth/session'&&req.method==='GET'){
   res.json({id:identity.userId,username:identity.username,displayName:identity.displayName,department:identity.department,departmentName:departmentNames[identity.department],roles,isAdmin:identity.department==='yonetim',portal:true,lan:true,mustChangePassword:false});return;
  }
  if(path.startsWith('/api/auth')||path.startsWith('/__lan')){res.status(403).json({message:'Kullanıcı ve şifre işlemleri ana uygulamadan yönetilir.'});return}
  const portalTrackingRead=identity.department==='satis'&&['GET','HEAD'].includes(req.method)&&['/api/planning','/api/planning/order-tracking'].includes(path);
  if(path.startsWith('/api/')&&!portalTrackingRead&&!allowedDepartment(identity.department,req.method,path,req.body)){
   res.status(403).json({message:'Bu işlem için departman yetkiniz yok.'});return;
  }
  const testWorkflow=process.env.MCI_PLANNING_TEST_TRANSFER==='true'&&req.method==='POST'&&['/api/planning/requests/workflow-start','/api/planning/requests/workflow-resume'].includes(path);
  // Service-level OperationReport permission and target checks still run for both routes.
  const recovery=['yonetim','planlama'].includes(identity.department)&&req.method==='POST'&&['/api/planning/jobs/recovery-preview','/api/planning/jobs/recovery-confirm'].includes(path);
  if(!testWorkflow&&!recovery&&!['GET','HEAD'].includes(req.method)&&!['/api/planning/requests/context','/api/planning/requests/workflow-preview','/api/planning/refresh','/api/planning/calculate','/api/view-preferences/order-planning','/api/view-preferences/sales-operations','/api/mikro-settings/test','/api/planning-actions/read','/api/planning-actions/refresh'].includes(path)){res.status(403).json({message:'Bu aşamada planlama yalnız veri okuma için açık. Mikro’ya yazma işlemleri kapalı.'});return}
  if(!path.startsWith('/api/')&&!['GET','HEAD'].includes(req.method)){res.sendStatus(403);return}
  if(identity.requestedRole&&!roles.includes(identity.requestedRole as 'planlama'|'arge')){res.status(403).json({message:'Bu çalışma alanı için yetkiniz yok.'});return}
  req.headers['x-pilot-role']=identity.requestedRole||roles[0];
  req.headers['x-lan-user']=identity.username;
  req.headers['x-mci-user-id']=identity.userId;
  next();
 }};
}
