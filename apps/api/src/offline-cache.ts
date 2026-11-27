import {sharedMikroEnabled,sharedMikroStatus} from './shared-mikro.js';
import type {Request,Response,NextFunction} from 'express';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {offlineEnabled} from './offline-state.js';
const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
const cacheable=new Set(['/api/planning/requests/material-options','/api/planning','/api/planning/progress','/api/planning/sales','/api/planning/work-orders','/api/planning/work-orders/raw-materials','/api/planning/jobs','/api/planning/jobs/pdf','/api/planning/jobs/form','/api/planning/requests']);
export function offlineCache(){return async(req:Request,res:Response,next:NextFunction)=>{try{
 const offline=await offlineEnabled(),url=new URL(req.originalUrl,'http://local'),path=url.pathname.replace(/\/$/,'');
 if(offline&&path==='/api/planning/requests/context'&&req.method==='POST'){
  if(req.headers['x-pilot-role']!=='planlama'){res.status(403).json({message:'Planlama yetkisi gerekir.'});return}
  res.json({offline:true,creation:{allowed:true,manualAllowed:false,reason:'Çevrimdışı taslak; güncel stok ve ihtiyaçlar aktarımda kontrol edilir.'},requests:[],defaultDepot:null,depotError:''});return;
 }
 if(req.method!=='GET'||!cacheable.has(path)){next();return}
 if(req.headers['x-pilot-role']!=='planlama'){res.status(403).json({message:'Planlama yetkisi gerekir.'});return}
 const status=sharedMikroEnabled()?await sharedMikroStatus():JSON.parse(await readFile('.local/mikro-api/settings.json','utf8').catch(()=>'{"settings":{}}'));
 url.searchParams.delete('refresh');url.searchParams.sort();const key=digest(JSON.stringify(status.settings)+path+'?'+url.searchParams.toString()),file='.local/offline/cache/'+key+'.json';
 if(offline){let cached:any;try{cached=JSON.parse(await readFile(file,'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}
  if(!cached&&path==='/api/planning'){
   const legacy=JSON.parse(await readFile('.local/planning/last-read.json','utf8').catch(()=>'null'));
   if(legacy?.loaded&&legacy.firm===status.settings.firmCode&&legacy.settingsRevision===status.settings.revision)cached={value:legacy,readAt:legacy.readAt};
  }
  if(!cached){res.status(503).json({message:'Bu ekranın verisi henüz yerelde saklanmamış. Mikro bağlantısı geldiğinde bir kez açıp yenileyin.'});return}
  res.setHeader('X-MCI-Offline','true');res.setHeader('X-MCI-Read-At',cached.readAt);
  const value=cached.value;res.json(value&&!Array.isArray(value)?{...value,offline:true,cachedAt:cached.readAt}:value);return;
 }
 const json=res.json.bind(res);res.json=((value:any)=>{if(res.statusCode<300&&value&&!(path==='/api/planning'&&!value.loaded)){const row=JSON.stringify({readAt:value.readAt||new Date().toISOString(),value});if(Buffer.byteLength(row)<16000000)void mkdir('.local/offline/cache',{recursive:true}).then(async()=>{const tmp=file+'.'+Math.random().toString(36).slice(2)+'.tmp';await writeFile(tmp,row);await rename(tmp,file)}).catch(()=>{})}return json(value)}) as any;next();
 }catch{res.status(503).json({message:'Yerel çevrimdışı verisi okunamadı; Mikro’ya işlem gönderilmedi.'})}}}
