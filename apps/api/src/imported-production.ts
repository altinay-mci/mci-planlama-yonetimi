import {BadRequestException,ConflictException} from '@nestjs/common';
import {createHash,randomUUID} from 'node:crypto';
import type {EntityManager} from 'typeorm';
import {deriveSemiFinishedCode,type defaultProductionRules} from '@mci/core';
import {ProductEntity} from './entities.js';
import {ProductionCard,ProductionRecipe,ProductionLink} from './production.entities.js';

export const isImportedProduct=(d:any)=>d.procurementType==='purchased'||String(d.mikroImport?.userFields?.Uretici_Tipi??'').trim()==='İthal Ürün';
export function importedSemiSuggestion(product:ProductEntity,rules:typeof defaultProductionRules.semi){
 let code='';try{code=deriveSemiFinishedCode(product.code,rules)}catch{code=(product.code+'-YM').slice(0,25)}
 return {code,nameTr:product.nameTr.slice(0,127)};
}
export async function importedRecipe(product:ProductEntity,m:EntityManager){
 const recipe=await m.findOneBy(ProductionRecipe,{outputProductId:product.id});
 if(!recipe)return null;
 const semi=await m.findOneBy(ProductionCard,{id:recipe.componentId});
 if(!semi||semi.stage!=='semi'||!semi.active)throw new ConflictException('İthal mamulün mevcut reçetesi aktif yarı mamul kartına bağlanmalı.');
 return {recipe,semi};
}
export async function createImportedSemi(m:EntityManager,input:{productId:string;productRevision:number;code:string;nameTr:string}){
 const nameTr=input.nameTr.replace(/^[İiIı]thal\s+yar[ıiİI]\s+mam[uü]l\s*(?:[\/:\-]\s*)?/i,'').trim();
 if(!nameTr||nameTr.length>127)throw new BadRequestException('Yarı mamul ürün adını kontrol edin.');
 const p=await m.findOneBy(ProductEntity,{id:input.productId});if(!p||!isImportedProduct(JSON.parse(p.dataJson)))throw new BadRequestException('İthal mamul seçin.');
 const linked=await importedRecipe(p,m);if(linked)return {semi:linked.semi,alreadyLinked:true};
 if(p.revision!==input.productRevision)throw new ConflictException('Mamul kaydı değişti; yeniden açın.');
 if(await m.existsBy(ProductionLink,{productId:p.id}))throw new ConflictException('Mevcut üretim zinciri korunuyor; ithal bağlantısını önce kontrol edin.');
 if(await m.existsBy(ProductEntity,{code:input.code}))throw new ConflictException('Yarı mamul kodu başka bir mamulde kullanılıyor.');
 let semi=await m.findOneBy(ProductionCard,{code:input.code});
 if(semi){if(semi.stage!=='semi'||!semi.active||JSON.parse(semi.dataJson).procurementType!=='purchased'||await m.existsBy(ProductionRecipe,{outputCardId:semi.id}))throw new ConflictException('Mevcut kart ithal yarı mamul olarak doğrulanamadı; başka kod seçin.');}
 else{semi=m.create(ProductionCard,{id:randomUUID(),stage:'semi',code:input.code,nameTr,material:'IMP',unit:'ADET',identityKey:createHash('sha256').update('imported-semi:'+input.code.toUpperCase()).digest('hex'),dataJson:JSON.stringify({procurementType:'purchased',imported:true,source:'imported-coating'}),active:true,revision:1,updatedAt:new Date()});await m.save(semi)}
 await m.save(m.create(ProductionRecipe,{id:randomUUID(),outputCardId:null,outputProductId:p.id,componentId:semi.id,quantity:1,revision:1,updatedAt:new Date()}));
 const d=JSON.parse(p.dataJson);d.procurementType='purchased';d.importCoating=true;d.importedSemiId=semi.id;p.dataJson=JSON.stringify(d);p.revision++;p.updatedAt=new Date();await m.save(p);
 return {semi,alreadyLinked:false};
}
