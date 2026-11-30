import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {PlanningService} from '../apps/api/dist/planning.service.js';
const cwd=process.cwd(),folder=await mkdtemp(join(tmpdir(),'mci-procurement-'));
const snapshot=()=>({settingsRevision:1,readAt:'2026-11-27T18:36:00Z',items:[{code:'F',stage:'finished',name:'Import',unit:'ADET',stock:0,minimum:0,bom:[],issues:['Asıl reçete eksik.']}],sourceMinimum:{F:0},orders:[{id:'o',number:'TEST',customer:'C',code:'F',quantity:3,remaining:3,delivered:0,date:'2026-11-27',due:'2026-12-01'}],supplies:[],warnings:[]});
try{process.chdir(folder);let calls=0;const mikro={status:async()=>({settings:{revision:1}}),transferSession:async(role,revision,fn)=>{calls++;return fn({read:async sql=>sql.includes('INFORMATION_SCHEMA')?[{COLUMN_NAME:'Record_uid'},{COLUMN_NAME:'Uretici_Tipi'}]:sql.includes('COUNT_BIG')?[{n:1}]:[{code:'F'}]})}};
 const service=new PlanningService(mikro);service.snapshot=snapshot();const result=await service.current('planlama');assert.equal(result.items[0].imported,true);assert(!result.items[0].issues.includes('Asıl reçete eksik.'));assert.equal(result.readAt,'2026-11-27T18:36:00Z');await service.current('planlama');assert.equal(calls,1);
 const offline=new PlanningService({...mikro,transferSession:async()=>{throw Error('offline')}});offline.snapshot=snapshot();const saved=await offline.current('planlama');assert.equal(saved.items[0].stock,0);assert(saved.warnings.some(w=>w.includes('İthal ürün bilgisi')));
 console.log('PASS: old snapshot import metadata upgrade, original stock timestamp preserved, one upgrade only, offline snapshot retained with explicit warning.');
}finally{process.chdir(cwd);await rm(folder,{recursive:true,force:true})}
