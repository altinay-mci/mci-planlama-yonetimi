import {sharedMikroEnabled} from './shared-mikro.js';
import {replaceFile} from './replace-file.js';
import type {MaterialSelection} from './request-material-selection.js';
import {Injectable,BadRequestException,ConflictException} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,readdir} from 'node:fs/promises';
import {ProductionRequestsService,RequestInput} from './production-requests.service.js';
import {RequestJobSqlService} from './request-job-sql.service.js';
import {MikroApiService} from './mikro-api.service.js';

@Injectable()
export class ProductionWorkflowService {
 private dir='.local/planning/workflows';
 private running=new Set<string>();
 private recovering=new Map<string,Promise<any>>();
 private codes=new Set<string>();
 constructor(private readonly requests:ProductionRequestsService,private readonly jobs:RequestJobSqlService,private readonly mikro:MikroApiService){}
 private path(id:string){if(!/^[\da-f-]{36}$/i.test(id))throw new BadRequestException('Geçersiz işlem.');return this.dir+'/'+id+'.json'}
 private async read(id:string):Promise<any>{try{return JSON.parse(await readFile(this.path(id),'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')throw new BadRequestException('İşlem bulunamadı.');throw e}}
 private async save(w:any){await mkdir(this.dir,{recursive:true});const file=this.path(w.id);await writeFile(file+'.tmp',JSON.stringify(w));await replaceFile(file+'.tmp',file)}
 private view(w:any){return {id:w.id,code:w.code,status:w.status,step:w.step,error:w.error,request:w.request,job:w.job,result:w.result,quantity:w.quantity,planningNote:w.planningNote,materialSelections:w.materialSelections,materialRevision:w.materialRevision}}
 async latest(code:string,role:string){await this.mikro.status(role);let files:string[]=[];try{files=await readdir(this.dir)}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}const rows=await Promise.all(files.filter(f=>/^[\da-f-]{36}\.json$/i.test(f)).map(f=>this.read(f.slice(0,-5))));const w=rows.filter(w=>w.code===code&&w.status!=='done'&&w.status!=='ready').sort((a,b)=>b.created-a.created)[0];return w?this.status(w.id,role):null}
 async preview(input:Omit<RequestInput,'depot'>&{materialSelections?:MaterialSelection[];materialRevision?:string},role:string){await this.mikro.status(role);if(await this.latest(input.code,role))throw new ConflictException('Bu üründe tamamlanmamış işlem var. Önce mevcut işleme devam edin.');await this.jobs.validateMaterials(input.code,role,input.materialSelections,input.materialRevision);const {materialSelections,materialRevision,...requestInput}=input;const p=await this.requests.preview(requestInput,role);const w={id:p.id,code:input.code,quantity:input.quantity,planningNote:input.planningNote??'',created:Date.now(),status:'ready',step:'request',requestTicket:p.id,materialSelections,materialRevision};await this.save(w);return {...p,workflowId:w.id}}
 async resume(code:string,requestId:string,role:string,planningNote?:string,materialSelections?:MaterialSelection[],materialRevision?:string){await this.mikro.status(role);const current=await this.latest(code,role);if(current){if(String(current.request?.id).replace(/[{}]/g,'').toLowerCase()!==requestId.toLowerCase())throw new ConflictException('Önce bu ürünün devam eden işlemini tamamlayın.');return this.start(current.id,role,materialSelections,materialRevision)}const context=await this.requests.context(code,role);const request=context.requests.find((r:any)=>String(r.id).replace(/[{}]/g,'').toLowerCase()===requestId.toLowerCase());if(!request||request.closed||request.job&&Number(request.status)!==0)throw new BadRequestException('Tamamlanabilecek bir talep veya planlanan iş emri seçin.');const w={id:randomUUID(),code,quantity:request.quantity,planningNote:planningNote??request.note??'',created:Date.now(),status:'ready',step:'job',request,materialSelections,materialRevision};await this.save(w);return this.start(w.id,role)}
 async status(id:string,role:string){await this.mikro.status(role);const w=await this.read(id);if(w.status==='running'&&!this.running.has(id)){w.status='failed';w.error='İşlem kesildi. Mevcut kayıtlar kontrol edilerek devam edilebilir.';await this.save(w)}if(w.status==='failed'&&!w.request&&w.requestTicket)return this.recoverWorkflow(w,role);return this.view(w)}
 private async recoverWorkflow(w:any,role:string){const current=this.recovering.get(w.id);if(current)return current;const task=(async()=>{try{const request=await this.requests.recover(w.requestTicket,role);if(request){w.request=request;w.step='job';w.error='';await this.save(w)}}catch(e){w.error=e instanceof Error?e.message:w.error;await this.save(w)}return this.view(w)})();this.recovering.set(w.id,task);try{return await task}finally{this.recovering.delete(w.id)}}
 async start(id:string,role:string,materialSelections?:MaterialSelection[],materialRevision?:string){await this.mikro.requireWrites(role,'ProductionRequest','WorkOrderCreate','WorkOrderActivate');const status=await this.mikro.status(role);if(sharedMikroEnabled()&&!status.transferEnabled)throw new BadRequestException('Test aktarımı henüz açık değil.');await this.jobs.checkTransferConnection(role);const w=await this.read(id);if(this.running.has(id)||w.status==='done')return this.view(w);if(this.codes.has(w.code))throw new ConflictException('Bu ürünün iş emri işlemi sürüyor.');if(materialSelections!==undefined){if(w.job||w.step==='active')throw new ConflictException('Planlanan iş emri oluştuktan sonra hammadde bu formdan değiştirilemez.');await this.jobs.validateMaterials(w.code,role,materialSelections,materialRevision);w.materialSelections=materialSelections;w.materialRevision=materialRevision;}if(this.running.has(id))return this.view(await this.read(id));if(this.codes.has(w.code))throw new ConflictException('Bu ürünün iş emri işlemi sürüyor.');this.running.add(id);this.codes.add(w.code);w.retry=w.status==='failed';w.status='running';w.error='';try{await this.save(w)}catch(e){this.running.delete(id);this.codes.delete(w.code);throw e}void this.run(w,role).catch(()=>{});return this.view(w)}
 private async run(w:any,role:string){try{
  if(!w.request){w.step='request';if(w.retry){const renewed=await this.requests.renew(w.requestTicket,role);w.requestTicket=renewed.id}await this.save(w);w.request=await this.requests.confirm(w.requestTicket,role);await this.save(w)}
  const context=await this.requests.context(w.code,role);
  const linked=context.requests.find((r:any)=>String(r.id).replace(/[{}]/g,'').toLowerCase()===String(w.request.id).replace(/[{}]/g,'').toLowerCase());
  if(!linked)throw new ConflictException('Oluşan talep bağlantısı doğrulanamadı.');
  if(linked.job&&Number(linked.status)===1){w.job=linked.job;w.result={job:linked.job,message:'İş emri aktif: '+linked.job}}
  else {
   w.step='job';await this.save(w);
   const p:any=await this.jobs.preview(w.request.id,role,undefined,w.materialSelections,w.materialRevision);
   const job=p.existing?p:await this.jobs.confirm(p.id,role);w.job=job.job;await this.save(w);
   w.step='active';await this.save(w);
   const activation=await this.jobs.activatePreview(w.request.id,role,w.planningNote);
   w.result=await this.jobs.activateConfirm(activation.id,role);
  }
  w.status='done';w.step='done';w.error='';await this.save(w);
 }catch(e){w.status='failed';w.error=e instanceof Error?e.message:'İşlem tamamlanamadı.';await this.save(w)}finally{this.running.delete(w.id);this.codes.delete(w.code)}}
}
