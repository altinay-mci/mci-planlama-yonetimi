import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {tmpdir,hostname} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';
import {fork} from 'node:child_process';import {once} from 'node:events';import {createHash,randomUUID} from 'node:crypto';
import {acquireOperationLock} from '../apps/api/dist/operation-lock.js';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const self=fileURLToPath(import.meta.url);
if(process.argv[2]==='worker'){
 try{const release=await acquireOperationLock(process.argv[3],process.argv[4]);process.send({ready:true});process.on('message',async()=>{await release();process.disconnect();});}catch(e){process.send({ready:false,message:e.message},()=>process.disconnect());}
}else{
 const start=(dir,job)=>{const child=fork(self,['worker',dir,job],{stdio:['ignore','ignore','pipe','ipc'],windowsHide:true});const ready=once(child,'message').then(([m])=>m);return {child,ready};};
 test('live owner is not displaced; hard kill releases OS lock and dead file is archived',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'mci-lock-')),job='test';const first=start(dir,job);assert.equal((await first.ready).ready,true);
  await assert.rejects(acquireOperationLock(dir,job),/işlem sürüyor/);
  const exit=once(first.child,'exit');first.child.kill('SIGKILL');await exit;
  const workers=Array.from({length:3},()=>start(dir,job));const results=await Promise.all(workers.map(w=>w.ready));assert.equal(results.filter(r=>r.ready).length,1);
  const winner=workers[results.findIndex(r=>r.ready)];const ended=once(winner.child,'exit');winner.child.send('release');await ended;
  const files=await readdir(dir);assert.equal(files.filter(f=>f.includes('.abandoned-')).length,1);assert.equal(files.filter(f=>f.endsWith('.lock')).length,0);
  const release=await acquireOperationLock(dir,job);await release();await release();
 });
 test('unknown legacy, live PID and foreign host owners fail closed',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'mci-lock-')),job='test',file=join(dir,hash(job)+'.lock');await writeFile(file,'');
  await assert.rejects(acquireOperationLock(dir,job),/Eski veya eksik/);assert.equal(await readFile(file,'utf8'),'');
  const owner={version:2,host:hostname(),pid:process.pid,token:randomUUID(),job};await writeFile(file,JSON.stringify(owner));await assert.rejects(acquireOperationLock(dir,job),/işlem sürüyor/);
  await writeFile(file,JSON.stringify({...owner,host:'foreign-host'}));await assert.rejects(acquireOperationLock(dir,job),/doğrulanamıyor/);
 });
}
