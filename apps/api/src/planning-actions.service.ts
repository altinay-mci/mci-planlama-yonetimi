import {Injectable,ForbiddenException,ConflictException,type OnModuleInit,type OnModuleDestroy} from '@nestjs/common';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';import {createHash,randomUUID} from 'node:crypto';
import {PlanningService} from './planning.service.js';import {actionHours,buildActionBoard,latestActionSlot,delayedAction} from './planning-actions-model.js';
@Injectable()
export class PlanningActionsService implements OnModuleInit,OnModuleDestroy{
 private state:any={latest:null,runs:{},notifications:[],reads:{},lastError:null};private timer:ReturnType<typeof setInterval>|undefined;private busy=false;private ready:Promise<void>=Promise.resolve();private writes=Promise.resolve();private folder='.local/planning-actions';
 constructor(private readonly planning:PlanningService){}
 async onModuleInit(){this.ready=this.load();await this.ready;this.timer=setInterval(()=>void this.tick().catch(()=>{}),30000);this.timer.unref();setTimeout(()=>void this.tick().catch(()=>{}),3000).unref()}
 onModuleDestroy(){if(this.timer)clearInterval(this.timer)}
 private async load(){try{this.state=JSON.parse(await readFile(this.folder+'/state.json','utf8'));if(!Array.isArray(this.state.notifications)||!this.state.runs||!this.state.reads)throw Error('Invalid action state')}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}}
 private persist(){const body=JSON.stringify(this.state);const next=this.writes.catch(()=>{}).then(async()=>{await mkdir(this.folder,{recursive:true});await writeFile(this.folder+'/state.tmp',body);await rename(this.folder+'/state.tmp',this.folder+'/state.json')});this.writes=next;return next}
 private authorize(role:string){if(role!=='planlama')throw new ForbiddenException('Aksiyon panosu Planlama yetkisi gerektirir.')}
 private user(value?:string){return createHash('sha256').update(value?.trim()||'local-planlama').digest('hex')}
 async current(role:string,user?:string){this.authorize(role);await this.ready;const read=new Set(this.state.reads[this.user(user)]??[]);return {latest:this.state.latest,running:this.busy,lastError:this.state.lastError,schedule:actionHours,timeZone:'Europe/Istanbul',notifications:this.state.notifications.slice(-30).reverse().map((n:any)=>({...n,delayed:delayedAction(n.slot,n.createdAt),read:read.has(n.id)}))}}
 async readNotifications(ids:string[],role:string,user?:string){this.authorize(role);await this.ready;const key=this.user(user);const valid=new Set(this.state.notifications.map((n:any)=>n.id));this.state.reads[key]=[...new Set<string>([...(this.state.reads[key]??[]),...ids.filter(id=>valid.has(id))])].filter(id=>valid.has(id));await this.persist();return {ok:true}}
 async refresh(role:string,user?:string){this.authorize(role);await this.ready;await this.collect();return this.current(role,user)}
 async tick(now=new Date()){await this.ready;const slot=latestActionSlot(now);if(!slot||this.busy)return;const run=this.state.runs[slot];if(run?.status==='done'||run?.attempts>=3||run?.retryAt>Date.now())return;await this.collect(slot,now)}
 private async collect(slot?:string,now=new Date()){
 if(this.busy)throw new ConflictException('Aksiyon hesabı sürüyor.');this.busy=true;try{
 if(slot){this.state.runs[slot]={status:'running',attempts:(this.state.runs[slot]?.attempts??0)+1,startedAt:now.toISOString()};await this.persist()}
 const data=await this.planning.refresh('planlama');const board=buildActionBoard(data,new Date(),this.state.latest);this.state.latest=board;this.state.lastError=null;
 if(slot){this.state.runs[slot].status='done';this.state.notifications.push({id:randomUUID(),slot,createdAt:new Date().toISOString(),kind:'success',counts:board.counts,changes:board.changes,message:`${slot.slice(11)} kontrolü: ${board.counts.finished} fason, ${board.counts.semi} yarı mamul, ${board.counts.blank} Blank aksiyonu.`})}
 this.state.notifications=this.state.notifications.slice(-200);const cutoff=Date.now()-15*86400000;this.state.runs=Object.fromEntries(Object.entries(this.state.runs).filter(([,v]:any)=>Date.parse(v.startedAt)>cutoff));await this.persist();
 }catch(e){this.state.lastError={at:new Date().toISOString(),message:'Mikro verileri yenilenemedi. Önceki hesap korunuyor; güncel veri olarak değerlendirmeyin.'};if(slot){const run=this.state.runs[slot];run.status='failed';run.retryAt=Date.now()+60000;if(run.attempts===1)this.state.notifications.push({id:randomUUID(),slot,createdAt:new Date().toISOString(),kind:'error',message:slot.slice(11)+' kontrolü tamamlanamadı. Önceki hesap korunuyor.'})}await this.persist();if(!slot)throw e;
 }finally{this.busy=false}}
}
