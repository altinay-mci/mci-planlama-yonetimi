import fs from 'node:fs';import path from 'node:path';import https from 'node:https';import http from 'node:http';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=path.join(root,'.local/lan'),webRoot=path.join(root,'apps/web/dist');
const cfg=JSON.parse(fs.readFileSync(path.join(dir,'config.json'),'utf8'));const authority=cfg.host+':'+cfg.port,origin='https://'+authority;
let apiChild=null,checking=false,backendReady=false;
const ipv4=s=>s.split('.').reduce((n,v)=>(n*256+Number(v))>>>0,0),[subnet,bits]=cfg.subnet.split('/'),mask=(0xffffffff<<(32-Number(bits)))>>>0;
function allowedIp(value){const ip=(value??'').replace(/^::ffff:/,'');return /^\d+\.\d+\.\d+\.\d+$/.test(ip)&&(ipv4(ip)&mask)===(ipv4(subnet)&mask);}
function audit(value){fs.appendFileSync(path.join(dir,'access.jsonl'),JSON.stringify({at:new Date().toISOString(),...value})+'\n');}
function security(res){res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));}
async function ensureApi(){if(checking)return;checking=true;try{let ok=false;try{const result=await fetch('http://127.0.0.1:'+cfg.apiPort+'/api/health',{signal:AbortSignal.timeout(2000)}).then(r=>r.json());ok=result.mode==='local-pilot'&&result.status==='ok';}catch{}backendReady=ok;if(!ok&&!apiChild){apiChild=spawn(process.execPath,[path.join(root,'apps/api/dist/main.js')],{cwd:root,windowsHide:true,stdio:['ignore','ignore','ignore']});apiChild.once('exit',code=>{audit({event:'owned-api-exit',code});apiChild=null;});apiChild.once('error',()=>{apiChild=null;});audit({event:'owned-api-started'});}}finally{checking=false;}}
const server=https.createServer({pfx:fs.readFileSync(path.join(dir,'server.pfx')),passphrase:cfg.pfxPassphrase,minVersion:'TLSv1.2',requestTimeout:30000,headersTimeout:15000},async(req,res)=>{
 security(res);let pathname='';try{
 if(!allowedIp(req.socket.remoteAddress)){audit({event:'network-denied',ip:req.socket.remoteAddress});json(res,403,{message:'Bu adres için yerel ağ erişimi yok.'});return;}
 if(req.headers.host!==authority){audit({event:'host-denied',ip:req.socket.remoteAddress});json(res,421,{message:'Tanımlı MCi bağlantı adresini kullanın.'});return;}
 const url=new URL(req.url,origin);pathname=decodeURIComponent(url.pathname);
 if(pathname==='/__lan/status'&&req.method==='GET'){json(res,200,{status:'ok',service:'mci-lan'});return;}
 if(pathname==='/__lan/certificate'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/pkix-cert','Content-Disposition':'attachment; filename="mci-ekip.cer"'});res.end(fs.readFileSync(path.join(dir,'mci-ekip.cer')));return;}
 // One authentication authority for HTTPS and local clients: the API owns users and sessions.
 if(pathname.startsWith('/api/')||pathname.startsWith('/__lan/')){
  if(!backendReady){json(res,503,{message:'Uygulama sunucusu hazırlanıyor. Birkaç saniye sonra yenileyin.'});return;}
  if(!['GET','HEAD','POST','PATCH','DELETE'].includes(req.method)){json(res,405,{message:'Geçersiz yöntem.'});return;}
  if(Number(req.headers['content-length']??0)>10*1024*1024){json(res,413,{message:'İstek çok büyük.'});return;}
  const headers={'accept':req.headers.accept??'application/json','x-mci-proxy-key':fs.readFileSync(path.join(root,'.local/auth/proxy-key'),'utf8'),'x-forwarded-host':authority,'x-mci-client-ip':req.socket.remoteAddress};
  for(const key of ['cookie','content-type','content-length','origin','x-lan-csrf','x-pilot-role'])if(req.headers[key])headers[key]=req.headers[key];
  const upstream=http.request({hostname:'127.0.0.1',port:cfg.apiPort,path:url.pathname+url.search,method:req.method,headers,timeout:30000},response=>{const out={};for(const name of ['content-type','content-disposition','content-length','set-cookie','location'])if(response.headers[name])out[name]=response.headers[name];res.writeHead(response.statusCode??502,out);response.pipe(res);});
  upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)json(res,502,{message:'Uygulama sunucusuna ulaşılamadı.'});else res.destroy();});req.on('aborted',()=>upstream.destroy());let bytes=0;req.on('data',chunk=>{bytes+=chunk.length;if(bytes>10*1024*1024){upstream.destroy();req.destroy();}});req.pipe(upstream);return;
 }
 if(!['GET','HEAD'].includes(req.method)){json(res,405,{message:'Geçersiz yöntem.'});return;}
 if(pathname.split('/').some(part=>part.startsWith('.')||part.includes('\\'))||pathname.includes('\0')){json(res,404,{message:'Bulunamadı.'});return;}
 let file=path.resolve(webRoot,'.'+pathname);if(!file.startsWith(webRoot+path.sep)&&file!==webRoot){json(res,404,{message:'Bulunamadı.'});return;}
 if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){if(path.extname(pathname)){json(res,404,{message:'Bulunamadı.'});return;}file=path.join(webRoot,'index.html');}
 const type={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'}[path.extname(file)]??'application/octet-stream';res.writeHead(200,{'Content-Type':type});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch{if(!res.headersSent)json(res,400,{message:'İstek işlenemedi.'});else res.destroy();}
});
server.on('tlsClientError',(error,socket)=>audit({event:'tls-client-error',code:error.code??'TLS_ERROR',ip:socket.remoteAddress}));
server.on('error',error=>{audit({event:'server-error',code:error.code});process.exitCode=1;clearInterval(monitor);});
const monitor=setInterval(()=>{ensureApi();},5000);
await ensureApi();server.listen(cfg.port,cfg.host,()=>{fs.writeFileSync(path.join(dir,'runtime.json'),JSON.stringify({pid:process.pid,host:cfg.host,port:cfg.port,startedAt:new Date().toISOString()},null,2));audit({event:'server-started',host:cfg.host,port:cfg.port});console.log('MCi ekip erişimi: '+origin);});
function stop(){clearInterval(monitor);server.close();if(apiChild)apiChild.kill();setTimeout(()=>process.exit(),1000).unref();}process.on('SIGINT',stop);process.on('SIGTERM',stop);
