import {readFile,writeFile,rename,mkdir,appendFile} from 'node:fs/promises';
import {randomBytes,scrypt as scryptCallback,timingSafeEqual,randomUUID} from 'node:crypto';
import {promisify} from 'node:util';
import type {Request,Response,NextFunction} from 'express';
import {allowedDepartment,departmentNames,departmentRoles,type Department} from './auth-policy.js';
const scrypt=promisify(scryptCallback),dir='.local/auth',file=dir+'/users.json';
type User={id:string;username:string;displayName:string;department:Department;active:boolean;salt:string;passwordHash:string;version:number;mustChangePassword:boolean;createdAt:string};
type Session={userId:string;version:number;csrf:string;expires:number};
const publicUser=(u:User)=>({id:u.id,username:u.username,displayName:u.displayName,department:u.department,departmentName:departmentNames[u.department],active:u.active,version:u.version,mustChangePassword:u.mustChangePassword,createdAt:u.createdAt});
const fail=(status:number,message:string)=>Object.assign(new Error(message),{status});
const hash=async(password:string,salt:string)=>(await scrypt(password,salt,64) as Buffer).toString('hex');
async function verify(password:string,u?:User){const actual=Buffer.from(await hash(password,u?.salt??'mci-invalid-account'),'hex'),expected=Buffer.from(u?.passwordHash??'0'.repeat(128),'hex');return !!u&&expected.length===actual.length&&timingSafeEqual(actual,expected);}
const goodPassword=(p:unknown):p is string=>typeof p==='string'&&p.length>=10&&p.length<=200;
const goodDepartment=(d:unknown):d is Department=>typeof d==='string'&&Object.hasOwn(departmentNames,d);
export async function createAuth(){
 await mkdir(dir,{recursive:true});let users:User[];let proxyKey:string;
 const readUsers=async():Promise<User[]>=>JSON.parse(await readFile(file,'utf8')).users;
 const saveUsers=async(list:User[])=>{const tmp=file+'.'+randomUUID()+'.tmp';await writeFile(tmp,JSON.stringify({version:1,users:list},null,2),{mode:0o600});await rename(tmp,file)};
 try{users=await readUsers()}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;
  const legacy=JSON.parse(await readFile('.local/lan/config.json','utf8').catch(()=>'{"users":[]}'));
  users=(legacy.users??[]).map((u:any)=>({id:randomUUID(),username:u.username,displayName:u.username,department:u.username==='yonetici'?'yonetim':u.roles.includes('planlama')?'planlama':'arge',active:true,salt:u.salt,passwordHash:u.passwordHash,version:1,mustChangePassword:false,createdAt:new Date().toISOString()}));
  if(!users.some(u=>u.department==='yonetim')){const password=randomBytes(18).toString('base64url'),salt=randomBytes(16).toString('hex');users.push({id:randomUUID(),username:'yonetici',displayName:'Sistem yöneticisi',department:'yonetim',active:true,salt,passwordHash:await hash(password,salt),version:1,mustChangePassword:true,createdAt:new Date().toISOString()});await writeFile(dir+'/yonetici-ilk-giris.txt','Kullanıcı adı: yonetici\r\nŞifre: '+password+'\r\nİlk girişte şifreyi değiştirin.\r\n',{mode:0o600});}
  else{const text=await readFile('.local/lan/ekip-giris-bilgileri.txt','utf8').catch(()=>''),password=text.match(/yonetici\r?\nŞifre: ([^\r\n]+)/)?.[1];if(password)await writeFile(dir+'/yonetici-ilk-giris.txt','Kullanıcı adı: yonetici\r\nŞifre: '+password+'\r\nMevcut yönetici hesabının bilgileri korunmuştur.\r\n',{mode:0o600});}
  await saveUsers(users);
 }
 try{proxyKey=await readFile(dir+'/proxy-key','utf8')}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;proxyKey=randomBytes(32).toString('base64url');await writeFile(dir+'/proxy-key',proxyKey,{mode:0o600});}
 const sessions=new Map<string,Session>(),attempts=new Map<string,{count:number;until:number}>();let mutation=Promise.resolve();
 const exclusive=async<T>(work:()=>Promise<T>)=>{const previous=mutation;let unlock!:()=>void;mutation=new Promise(r=>unlock=r);await previous;try{return await work()}finally{unlock()}};
 const audit=async(event:string,user:string,target?:string)=>appendFile(dir+'/audit.jsonl',JSON.stringify({at:new Date().toISOString(),event,user,target})+'\n');
 const token=(req:Request)=>String(req.headers.cookie??'').match(/(?:^|;\s*)mci_session=([A-Za-z0-9_-]+)/)?.[1];
 const getSession=async(req:Request)=>{const key=token(req),s=key?sessions.get(key):null;if(!s||s.expires<Date.now()){if(key)sessions.delete(key);return null}const u=(await readUsers()).find(u=>u.id===s.userId);if(!u?.active||u.version!==s.version){sessions.delete(key!);return null}return {key:key!,s,u}};
 const secure=(req:Request)=>req.headers['x-mci-proxy-key']===proxyKey;
 const cookie=(req:Request,value:string,age:number)=>`mci_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure(req)?'; Secure':''}`;
 const originOkay=(req:Request)=>{const origin=String(req.headers.origin??'');if(['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:3100'].includes(origin)&&!secure(req))return true;return secure(req)&&origin==='https://'+String(req.headers['x-forwarded-host']??'');};
 const profile=(req:Request,auth:NonNullable<Awaited<ReturnType<typeof getSession>>>)=>({...publicUser(auth.u),username:auth.u.username,roles:departmentRoles(auth.u.department),csrf:auth.s.csrf,lan:secure(req),isAdmin:auth.u.department==='yonetim'});
 const middleware=async(req:Request,res:Response,next:NextFunction)=>{try{
  const raw=req.path.replace(/\/$/,''),path=raw.replace(/^\/__lan\/session$/,'/api/auth/session').replace(/^\/__lan\/login$/,'/api/auth/login').replace(/^\/__lan\/logout$/,'/api/auth/logout');
  if(!path.startsWith('/api/')&&!path.startsWith('/__lan/'))return next();
  res.setHeader('Cache-Control','no-store');
  if(path==='/api/health'&&['GET','HEAD'].includes(req.method))return next();
  if(path==='/api/auth/login'&&req.method==='GET'){res.redirect('/');return}
  if(path==='/api/auth/login'&&req.method==='POST'){
   if(!originOkay(req))throw fail(403,'Giriş isteği doğrulanamadı.');const body=req.body??{},username=typeof body.username==='string'?body.username.trim().toLowerCase():'',password=typeof body.password==='string'?body.password:'';
   if(password.length>200||username.length>50)throw fail(400,'Kullanıcı adı veya şifre hatalı.');const key=secure(req)?String(req.headers['x-mci-client-ip']??'gateway'):req.ip??'local',a=attempts.get(key);if(a&&a.until>Date.now()&&a.count>=10)throw fail(429,'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.');
   const u=(await readUsers()).find(u=>u.username===username);const valid=await verify(password,u);if(!valid||!u?.active){const bucket=a&&a.until>Date.now()?a:{count:0,until:Date.now()+900000};bucket.count++;attempts.set(key,bucket);await audit('LOGIN_FAILED','unknown');throw fail(401,'Kullanıcı adı veya şifre hatalı.')}
   attempts.delete(key);const id=randomBytes(32).toString('base64url'),s={userId:u.id,version:u.version,csrf:randomBytes(32).toString('base64url'),expires:Date.now()+8*3600000};if(sessions.size>=512)sessions.delete(sessions.keys().next().value!);sessions.set(id,s);res.setHeader('Set-Cookie',cookie(req,id,8*3600));await audit('LOGIN',u.username);if(String(req.headers['content-type']).startsWith('application/x-www-form-urlencoded'))res.redirect(303,'/');else res.json(profile(req,{key:id,s,u}));return;
  }
  const auth=await getSession(req);if(!auth)throw fail(401,'Oturum açmanız gerekiyor.');
  if(path==='/api/auth/session'&&req.method==='GET'){res.json(profile(req,auth));return}
  if(!['GET','HEAD'].includes(req.method)&&(!originOkay(req)||req.headers['x-lan-csrf']!==auth.s.csrf))throw fail(403,'İstek doğrulanamadı. Sayfayı yenileyin.');
  if(path==='/api/auth/logout'&&req.method==='POST'){sessions.delete(auth.key);res.setHeader('Set-Cookie',cookie(req,'',0));await audit('LOGOUT',auth.u.username);res.json({ok:true});return}
  if(path==='/api/auth/password'&&req.method==='POST'){
   if(!goodPassword(req.body?.password))throw fail(400,'Yeni şifre 10–200 karakter olmalı.');if(!await verify(req.body.currentPassword??'',auth.u))throw fail(400,'Mevcut şifre hatalı.');
   await exclusive(async()=>{const list=await readUsers(),u=list.find(u=>u.id===auth.u.id);if(!u?.active||u.version!==auth.u.version)throw fail(409,'Oturum bilgisi değişti; yeniden giriş yapın.');u.salt=randomBytes(16).toString('hex');u.passwordHash=await hash(req.body.password,u.salt);u.version++;u.mustChangePassword=false;await saveUsers(list);auth.s.version=u.version;auth.u=u;});await audit('PASSWORD_CHANGED',auth.u.username);res.json(profile(req,auth));return;
  }
  if(auth.u.mustChangePassword)throw fail(403,'Devam etmeden önce şifrenizi değiştirin.');
  if(path.startsWith('/api/auth/users')){
   if(auth.u.department!=='yonetim')throw fail(403,'Kullanıcı yönetimi yalnız yönetici hesabına açıktır.');
   if(path==='/api/auth/users'&&req.method==='GET'){res.json({users:(await readUsers()).map(publicUser),departments:departmentNames});return}
   const match=/^\/api\/auth\/users\/([a-f0-9-]{36})(\/reset-password)?$/i.exec(path),body=req.body??{};
   if(path==='/api/auth/users'&&req.method==='POST'){
    if(Object.keys(body).some(k=>!['username','displayName','department','password'].includes(k))||typeof body.username!=='string'||!/^[a-z0-9][a-z0-9._-]{2,49}$/.test(body.username)||typeof body.displayName!=='string'||!body.displayName.trim()||body.displayName.length>100||!goodDepartment(body.department)||!goodPassword(body.password))throw fail(400,'Kullanıcı adı, ad soyad, yetki profili ve en az 10 karakterlik geçici şifre girin.');
    await exclusive(async()=>{const list=await readUsers();if(list.some(u=>u.username===body.username))throw fail(409,'Bu kullanıcı adı zaten var.');const salt=randomBytes(16).toString('hex');list.push({id:randomUUID(),username:body.username,displayName:body.displayName.trim(),department:body.department,active:true,salt,passwordHash:await hash(body.password,salt),version:1,mustChangePassword:true,createdAt:new Date().toISOString()});await saveUsers(list)});await audit('USER_CREATED',auth.u.username,body.username);res.status(201).json({ok:true});return;
   }
   if(match&&req.method==='PATCH'&&!match[2]){
    if(Object.keys(body).some(k=>!['displayName','department','active','version'].includes(k))||!Number.isInteger(body.version)||typeof body.active!=='boolean'||typeof body.displayName!=='string'||!body.displayName.trim()||body.displayName.length>100||!goodDepartment(body.department))throw fail(400,'Kullanıcı alanlarını kontrol edin.');
    await exclusive(async()=>{const list=await readUsers(),u=list.find(u=>u.id===match[1]);if(!u)throw fail(404,'Kullanıcı bulunamadı.');if(u.version!==body.version)throw fail(409,'Kullanıcı bilgisi değişti; yeniden yükleyin.');if(u.id===auth.u.id&&(!body.active||body.department!=='yonetim'))throw fail(400,'Kendi yönetici yetkinizi kapatamazsınız.');Object.assign(u,{displayName:body.displayName.trim(),department:body.department,active:body.active,version:u.version+1});if(!list.some(u=>u.active&&u.department==='yonetim'))throw fail(400,'En az bir aktif yönetici gerekli.');await saveUsers(list);if(u.id===auth.u.id)auth.s.version=u.version;});await audit('USER_UPDATED',auth.u.username,match[1]);res.json({ok:true});return;
   }
   if(match?.[2]&&req.method==='POST'){
    if(!goodPassword(body.password)||Object.keys(body).some(k=>k!=='password'))throw fail(400,'Geçici şifre 10–200 karakter olmalı.');await exclusive(async()=>{const list=await readUsers(),u=list.find(u=>u.id===match[1]);if(!u)throw fail(404,'Kullanıcı bulunamadı.');u.salt=randomBytes(16).toString('hex');u.passwordHash=await hash(body.password,u.salt);u.version++;u.mustChangePassword=true;await saveUsers(list)});await audit('PASSWORD_RESET',auth.u.username,match[1]);res.json({ok:true});return;
   }
   throw fail(404,'İşlem bulunamadı.');
  }
  if(!allowedDepartment(auth.u.department,req.method,path,req.body))throw fail(403,auth.u.department==='arge'?'Ar-Ge yalnız teknik ölçüleri ve üretici kodunu değiştirebilir.':'Bu işlem için departman yetkiniz yok.');
  const roles=departmentRoles(auth.u.department),requested=req.headers['x-pilot-role'];if(requested&&!roles.includes(requested as any))throw fail(403,'Bu çalışma alanı için yetkiniz yok.');req.headers['x-pilot-role']=String(requested??roles[0]);req.headers['x-lan-user']=auth.u.username;req.headers['x-mci-department']=auth.u.department;next();
 }catch(e){const error=e as Error&{status?:number};res.status(error.status??500).json({message:error.status?error.message:'Kimlik doğrulama işlemi tamamlanamadı.'})}};
 return {middleware};
}
