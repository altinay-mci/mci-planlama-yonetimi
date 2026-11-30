import {Injectable,ForbiddenException,type OnModuleInit,type OnModuleDestroy} from '@nestjs/common';
import {DataSource,In} from 'typeorm';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {MikroApiService} from './mikro-api.service.js';
import {ProductEntity,SchemeEntity} from './entities.js';
import {offlineEnabled} from './offline-state.js';
import {replaceFile} from './replace-file.js';
import {readManagementSales,type LocalSalesProduct} from './management-sales.source.js';
import {salesReport,salesRefreshMs,validateFacts,type SalesFact,type SalesFilters} from './management-sales.model.js';
import {historicalSalesQuantities} from './management-sales.history.js';
type Snapshot={version:1;scope:string;readAt:string;startedAt:string;rows:SalesFact[]};
@Injectable()
export class ManagementSalesService implements OnModuleInit,OnModuleDestroy{
 private snapshot:Snapshot|null=null;private ready:Promise<void>=Promise.resolve();private timer:ReturnType<typeof setInterval>|undefined;private startup:ReturnType<typeof setTimeout>|undefined;
 private busy:Promise<void>|null=null;private lastAttempt:number=0;private lastError:{at:string;message:string}|null=null;
 private folder='.local/management-sales';
 constructor(private readonly mikro:MikroApiService,private readonly data:DataSource){}
 async onModuleInit(){this.ready=this.load();await this.ready;this.timer=setInterval(()=>void this.tick().catch(()=>{}),60000);this.timer.unref();this.startup=setTimeout(()=>void this.tick().catch(()=>{}),3000);this.startup.unref()}
 onModuleDestroy(){if(this.timer)clearInterval(this.timer);if(this.startup)clearTimeout(this.startup)}
 private authorize(department:string){if(department!=='yonetim')throw new ForbiddenException('Satış analizi yalnız Yönetim hesabına açıktır.')}
 private async load(){try{const snapshot=JSON.parse(await readFile(this.folder+'/snapshot.json','utf8'));if(snapshot.version!==1||!snapshot.scope||!Number.isFinite(Date.parse(snapshot.readAt)))throw Error('Invalid sales snapshot');validateFacts(snapshot.rows);this.snapshot=snapshot}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')this.lastError={at:new Date().toISOString(),message:'Yerel satış kopyası doğrulanamadı. Yeniden veri çekilmesi gerekiyor.'}}}
 private async scope(){const {settings}=await this.mikro.status('planlama');return createHash('sha256').update(JSON.stringify([settings.baseUrl,settings.firmCode,settings.year,settings.firmNo,settings.branchNo])).digest('hex')}
 async current(department:string,filters:SalesFilters={}){this.authorize(department);await this.ready;
  const scope=await this.scope(),snapshot=this.snapshot?.scope===scope?this.snapshot:null,offline=await offlineEnabled();
  const history=!snapshot?await this.historical():null,readAt=snapshot?.readAt??history?.readAt??null;
  return {loaded:!!snapshot,readAt,offline,stale:!!history||offline||!!this.lastError||!readAt||Date.now()-Date.parse(readAt)>salesRefreshMs,running:!!this.busy,refreshMinutes:15,nextRefreshAt:new Date(Math.max(Date.now(),(this.lastAttempt||Date.parse(readAt??'')||Date.now())+salesRefreshMs)).toISOString(),lastError:this.lastError,firm:'SBACNC_TEST',basis:'Fatura tarihi · Mamul satışları ve iadeleri · Mal bedeli eksi iskontolar · KDV ve masraflar hariç',addressBasis:'Satış hareketinin bağlı olduğu cari adres kaydı',...(snapshot?salesReport(snapshot.rows,filters):history??{message:'Bu rapor için henüz başarılı Mikro okuması bulunmuyor. Bağlantı sağlandığında veriler çekilecek.',rows:[],options:{},currencies:[]})};
 }
 private async historical(){
  try{const saved=JSON.parse(await readFile('.local/planning/snapshot.json','utf8')),status=await this.mikro.status('planlama');if(status.settings.firmCode!=='SBACNC_TEST'||saved.settingsRevision!==status.settings.revision)return null;const codes=historicalSalesQuantities(saved,[]).rows.map(r=>r.code);return historicalSalesQuantities(saved,await this.localProducts(codes))}
  catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')this.lastError={at:new Date().toISOString(),message:'Geçmiş satış miktarı kopyası okunamadı veya doğrulanamadı. Sonraki Mikro bağlantısında yenilenecek.'};return null}
 }
 async refresh(department:string,filters:SalesFilters={}){this.authorize(department);await this.ready;await this.collect();return this.current(department,filters)}
 async tick(now=Date.now()){await this.ready;if(this.busy||now<(this.lastAttempt||Date.parse(this.snapshot?.readAt??'')||0)+salesRefreshMs)return;await this.collect()}
 private async localProducts(codes?:string[]):Promise<LocalSalesProduct[]>{
  const [products,schemes]=await Promise.all([this.data.manager.find(ProductEntity,{select:{code:true,kind:true,dataJson:true,schemeId:true},...(codes?{where:{code:In(codes)}}:{})}),this.data.manager.find(SchemeEntity,{select:{id:true,configJson:true}})]),configs=new Map(schemes.map(s=>[s.id.toLowerCase(),JSON.parse(s.configJson)]));
  return products.map(p=>{const d=JSON.parse(p.dataJson),config=configs.get(p.schemeId.toLowerCase()),component=config?.components?.find((c:any)=>c.key==='series'),option=component?.options?.find((o:any)=>(o.id??o.code)===d.features?.series);return {code:p.code,kind:p.kind,procurementType:d.procurementType,shortCode:d.shortCode??'',series:p.kind==='special'?'':d.mikroImport?.userFields?.Katalog_serisi||option?.label||''}});
 }
 private async collect(){if(this.busy)return this.busy;
  this.lastAttempt=Date.now();const startedAt=new Date(this.lastAttempt).toISOString();
  const run=(async()=>{try{
   if(await offlineEnabled())throw Error('Çevrimdışı mod açık. Son başarılı satış verileri korunuyor.');
   const scope=await this.scope(),local=await this.localProducts();
   const rows=await this.mikro.transferSession('planlama',undefined,c=>readManagementSales(c.read,local));
   if(scope!==await this.scope())throw Error('Mikro hedefi okuma sırasında değişti; yeni kopya kullanılmadı.');
   const snapshot:Snapshot={version:1,scope,startedAt,readAt:new Date().toISOString(),rows};
   await mkdir(this.folder,{recursive:true});await writeFile(this.folder+'/snapshot.tmp',JSON.stringify(snapshot),{mode:0o600});await replaceFile(this.folder+'/snapshot.tmp',this.folder+'/snapshot.json');
   this.snapshot=snapshot;this.lastError=null;
  }catch(e){this.lastError={at:new Date().toISOString(),message:await offlineEnabled()?'Çevrimdışı mod açık. Son başarılı satış verileri korunuyor.':e instanceof Error?e.message:'Mikro satış verileri yenilenemedi. Son başarılı veri korunuyor.'};}
  })();this.busy=run;try{await run}finally{this.busy=null}
 }
}
