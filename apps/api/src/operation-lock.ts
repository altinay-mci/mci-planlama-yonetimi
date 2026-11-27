import {createServer} from 'node:net';
import {mkdir,realpath,readFile,open,rename,unlink} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {hostname} from 'node:os';
import {ConflictException} from '@nestjs/common';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const blocked=()=>new ConflictException('Bu iş emrinde işlem sürüyor veya kilit sahibi doğrulanamıyor.');

// The OS-owned IPC endpoint serializes *all* file inspection, takeover and release.
// A time-based lease is intentionally not used: a paused process still owns its lock.
export async function acquireOperationLock(folder:string,job:string){
 await mkdir(folder,{recursive:true});
 const canonical=await realpath(folder),key=hash([canonical.toLowerCase(),job]);
 if(canonical.startsWith('\\\\'))throw new ConflictException('Üretim kilidi yerel diskte tutulmalı.');
 const path=process.platform==='win32'?'\\\\.\\pipe\\mci-operation-'+key:process.platform==='linux'?'\0mci-operation-'+key:null;
 if(!path)throw new ConflictException('Bu sistemde güvenli üretim kilidi desteklenmiyor.');
 const server=createServer(socket=>socket.destroy());
 await new Promise<void>((resolve,reject)=>{server.once('error',()=>reject(blocked()));server.listen({path,exclusive:true},resolve);});
 const close=()=>new Promise<void>(resolve=>server.close(()=>resolve()));
 const file=canonical+'/'+hash(job)+'.lock',token=randomUUID();
 try{
  let text:string|undefined;try{text=await readFile(file,'utf8');}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  if(text!==undefined){
   let owner:any;try{owner=JSON.parse(text);}catch{throw new ConflictException('Eski veya eksik kilit kaydı. Önceki uygulamanın kapalı olduğu yönetici tarafından doğrulanmalı.');}
   if(owner.version!==2||owner.host!==hostname()||owner.job!==job||!Number.isSafeInteger(owner.pid)||owner.pid<=0||typeof owner.token!=='string')throw blocked();
   // PID reuse is deliberately conservative: an existing PID is never reclaimed.
   try{process.kill(owner.pid,0);throw blocked();}catch(e){if((e as NodeJS.ErrnoException).code!=='ESRCH')throw e;}
   await rename(file,file+'.abandoned-'+token);
  }
  const tmp=file+'.new-'+token;
  const handle=await open(tmp,'wx');try{await handle.writeFile(JSON.stringify({version:2,host:hostname(),pid:process.pid,token,job,createdAt:new Date().toISOString()}));await handle.sync();}finally{await handle.close();}
  await rename(tmp,file);
  let released=false;
  return async()=>{
   if(released)return;released=true;
   try{const owner=JSON.parse(await readFile(file,'utf8'));if(owner.token!==token)throw blocked();await unlink(file);}finally{await close();}
  };
 }catch(e){await close();throw e;}
}
