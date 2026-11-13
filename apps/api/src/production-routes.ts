import {productionOrderCodeSql,productionOrderIds} from './product-search-sql.js';
import {mergeImportedPatch} from './imported-production-patch.js';
import {ProductionConsumable} from './production-consumable.entity.js';
import {consumableValue,validateConsumables} from './operation-consumables.js';
import {BadRequestException,ConflictException,NotFoundException} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import {DataSource,EntityManager,In} from 'typeorm';
import {ChangeEntity,ProductEntity} from './entities.js';
import {ProductionCard,ProductionLink,ProductionRecipe,ProductionReference,ProductionRoute} from './production.entities.js';
import type {RouteStage,RouteStep} from './production.service.js';
const uuid=(v:string)=>v.toLowerCase();
const normalize=(steps:RouteStep[])=>steps.map(s=>({operationCode:s.operationCode,description:s.description,workCenterType:s.workCenterType??'center',workCenterCode:s.workCenterCode,setupSeconds:s.setupSeconds,runSeconds:s.runSeconds,...(s.consumables?.length?{consumables:s.consumables.map(c=>({consumableId:c.consumableId,quantity:c.quantity,unitIndex:c.unitIndex}))}:{})}));
export type RouteSave={productId:string;stage:RouteStage;targetId:string;productRevision:number;revision:number;steps:RouteStep[]};

/** Routes belong to the selected production stock card or finished product. */
export class ProductionRoutes{
 constructor(private readonly data:DataSource){}
 async library(q:string,page:number,stage:RouteStage|'all'='all'){
  const query=this.data.getRepository(ProductionRoute).createQueryBuilder('r')
   .leftJoin(ProductionCard,'c','c.id=r.outputCardId').leftJoin(ProductEntity,'p','p.id=r.outputProductId')
   .where("r.stepsJson<>'[]' AND ((r.outputProductId IS NULL AND c.active=1 AND c.stage IN ('blank','semi')) OR (r.outputCardId IS NULL AND p.active=1))");
  if(stage!=='all')query.andWhere(stage==='finished'?'p.id IS NOT NULL':'c.stage=:stage',{stage});
  if(q.trim())query.andWhere(`(c.code LIKE :q ESCAPE '!' OR c.nameTr LIKE :q ESCAPE '!' OR p.code LIKE :q ESCAPE '!' OR p.nameTr LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.orderCode') LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.shortCode') LIKE :q ESCAPE '!' OR ${productionOrderCodeSql('c')})`,{orderIds:await productionOrderIds(this.data,q),q:'%'+q.trim().replace(/[!%_\[\]]/g,'!$&')+'%'});
  const total=await query.getCount();const rows=await query.select(['r.id AS id','r.revision AS revision','r.stepsJson AS stepsJson','COALESCE(c.code,p.code) AS code','COALESCE(c.nameTr,p.nameTr) AS name',"CASE WHEN p.id IS NOT NULL THEN 'finished' ELSE c.stage END AS stage"]).orderBy('COALESCE(c.code,p.code)','ASC').addOrderBy('r.id','ASC').offset((page-1)*20).limit(20).getRawMany();
  const items:{id:string;code:string;name:string;stage:RouteStage;revision:number;steps:RouteStep[]}[]=rows.map(r=>({...r,id:uuid(r.id),steps:normalize(JSON.parse(r.stepsJson)),stepsJson:undefined}));
  const ids=new Set(items.flatMap(r=>r.steps.flatMap(s=>s.consumables??[]).map(c=>uuid(c.consumableId))));const consumableItems=ids.size?(await this.data.manager.find(ProductionConsumable)).filter(c=>ids.has(uuid(c.id))).map(consumableValue):[];
  return {items,consumableItems,total,page,limit:20,stage,source:'Yerel kayıtlı Blank, yarı mamul ve mamul rotaları'};
 }
 private async context(productId:string,stage:RouteStage,m:EntityManager){
  const rows=await m.query(`SELECT p.[id] AS productId,p.[code],p.[revision] AS productRevision,p.[dataJson],s.[configJson],l.[blankId],l.[semiId],b.[code] AS blankCode,h.[code] AS semiCode
   FROM [Product] p JOIN [CodingScheme] s ON s.id=p.schemeId LEFT JOIN [ProductionLink] l ON l.productId=p.id LEFT JOIN [ProductionCard] b ON b.id=l.blankId LEFT JOIN [ProductionCard] h ON h.id=l.semiId WHERE p.id=@0`,[productId]);
  if(!rows.length)throw new NotFoundException('Ürün bulunamadı.');const row=rows[0];
  if(!row.blankId||!row.semiId)throw new ConflictException('Önce ürünün reçete bağlantılarını oluşturun.');
  const cardId=stage==='blank'?row.blankId:stage==='semi'?row.semiId:null;
  const where=cardId?{outputCardId:cardId}:{outputProductId:productId};
  return {...row,productId:uuid(productId),stage,targetId:uuid(cardId??productId),code:stage==='blank'?row.blankCode:stage==='semi'?row.semiCode:row.code,where,outputCardId:cardId,outputProductId:cardId?null:productId};
 }
 private async importedSource(ctx:any,m:EntityManager){const value=ctx.stage==='finished'?ctx.dataJson:(await m.findOneByOrFail(ProductionCard,{id:ctx.targetId})).dataJson;const source=JSON.parse(value).mikroProductionSource;return ['MikroDesktop_SBACNC','MikroDesktop_SBACNC_TEST'].includes(source?.database)&&source.stock?.sto_kod===ctx.code?source:null;}
 async read(productId:string,stage:RouteStage,m=this.data.manager){
 const ctx=await this.context(productId,stage,m);const route=await m.findOneBy(ProductionRoute,ctx.where);
 const sharedProducts=stage==='finished'?1:await m.count(ProductionLink,{where:stage==='blank'?{blankId:ctx.blankId}:{semiId:ctx.semiId}});
 const imported=await this.importedSource(ctx,m);const source=imported?{timeReview:imported.timeReview??[],database:imported.database,importedAt:imported.importedAt,sourceHash:imported.sourceHash,unresolvedCenters:imported.routes.filter((r:any)=>Number(r.URt_ismerkezi_tipi)===0&&!r.URt_IsmerkeziveyaGrupKod).map((r:any)=>r.URt_OpKod),timeModes:[...new Set(imported.routes.map((r:any)=>Number(r.URt_RotaIsMerkeziveSureTespitTipi)))]}:null;
 const selectedIds=new Set(route?normalize(JSON.parse(route.stepsJson)).flatMap(s=>s.consumables??[]).map(c=>c.consumableId.toLowerCase()):[]);const consumableItems=selectedIds.size?(await m.find(ProductionConsumable)).filter(c=>selectedIds.has(c.id.toLowerCase())).map(consumableValue):[];
 return {consumableItems,source,productId:ctx.productId,productRevision:ctx.productRevision,stage,targetId:ctx.targetId,code:ctx.code,sharedProducts,revision:route?.revision??0,steps:route?normalize(JSON.parse(route.stepsJson)):[],timeUnit:'second'};
 }
 private async validate(steps:RouteStep[],m:EntityManager,imported:any){
  const refs=await m.find(ProductionReference,{where:{active:true}});const equal=(a:string,b:string)=>a.trim().toLocaleUpperCase('tr-TR')===b.trim().toLocaleUpperCase('tr-TR');
  const normalized:RouteStep[]=[];for(const [index,step]of steps.entries()){const type=step.workCenterType??'center';const operation=refs.find(r=>r.kind==='operation'&&equal(r.code,step.operationCode));const place=refs.find(r=>r.kind===type&&equal(r.code,step.workCenterCode));const preserveEmpty=type==='center'&&!step.workCenterCode.trim()&&imported?.routes.some((r:any)=>r.URt_OpKod===operation?.code&&Number(r.URt_ismerkezi_tipi)===0&&!r.URt_IsmerkeziveyaGrupKod);if(!operation||(!place&&!preserveEmpty)||!['center','group'].includes(type)||![step.setupSeconds,step.runSeconds].every(n=>Number.isInteger(n)&&n>=0&&n<=2147483647))throw new BadRequestException(`${index+1}. operasyonda geçerli yerel tanım ve süre seçin.`);normalized.push({...step,operationCode:operation.code,workCenterType:type,workCenterCode:place?.code??'',...(step.consumables?.length?{consumables:await validateConsumables(step.consumables,m)}:{})});}return normalized;
 }
 private pin(ctx:any,input:{targetId:string;productRevision:number}){if(ctx.targetId!==uuid(input.targetId)||ctx.productRevision!==input.productRevision)throw new ConflictException('Ürün veya üretim bağlantısı değişti; yeniden yükleyin.');}
 async save(input:RouteSave,m:EntityManager){
 const ctx=await this.context(input.productId,input.stage,m);this.pin(ctx,input);const old=await m.findOneBy(ProductionRoute,ctx.where);
 if((old?.revision??0)!==input.revision)throw new ConflictException('Rota başka bir işlemde değişti; yeniden yükleyin.');
 const steps=await this.validate(input.steps,m,await this.importedSource(ctx,m));
 const imported=await this.importedSource(ctx,m);if(imported){const previous=old?normalize(JSON.parse(old.stepsJson)):[];if(previous.length!==steps.length)throw new BadRequestException('Kaynak rotada satır ekleme/silme eşlemesi henüz desteklenmiyor.');const source=[...imported.routes].sort((a:any,b:any)=>Number(a.URt_SatirNo)-Number(b.URt_SatirNo));if(source.length!==steps.length||source.some((r:any,n:number)=>r.URt_OpKod!==previous[n]?.operationCode))throw new BadRequestException('Kaynak rota sırası doğrulanamadı.');const map:Record<string,string>={operationCode:'URt_OpKod',description:'URt_Aciklama',workCenterCode:'URt_IsmerkeziveyaGrupKod',workCenterType:'URt_ismerkezi_tipi',setupSeconds:'URt_SabitHazirlikSuresi',runSeconds:'URt_DegiskenOperasyonSuresi'};const changes=steps.map((step:any,position:number)=>({position,values:Object.fromEntries(Object.entries(map).filter(([key])=>step[key]!==previous[position]?.[key as keyof RouteStep]).map(([key,field])=>[field,key==='workCenterType'?(step[key]==='group'?1:0):step[key]]))})).filter(c=>Object.keys(c.values).length);if(changes.length){const entity=ctx.stage==='finished'?await m.findOneByOrFail(ProductEntity,{id:ctx.productId}):await m.findOneByOrFail(ProductionCard,{id:ctx.targetId});const d=JSON.parse(entity.dataJson);d.routePatchRows=mergeImportedPatch(d.routePatchRows,source,'URt_SatirNo',{URt_RotaUrunKodu:ctx.code,URt_cinsi:0},changes);entity.dataJson=JSON.stringify(d);await m.save(entity)}}
 await m.save(m.create(ProductionRoute,{id:old?.id??randomUUID(),outputCardId:ctx.outputCardId,outputProductId:ctx.outputProductId,templateId:null,stepsJson:JSON.stringify(steps),revision:input.revision+1,updatedAt:new Date()}));
 await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'PRODUCTION_ROUTE_SAVED',detailsJson:JSON.stringify({productId:ctx.productId,stage:ctx.stage,code:ctx.code,before:old,after:steps}),createdAt:new Date()});
 return this.read(input.productId,input.stage,m);
 }
}


