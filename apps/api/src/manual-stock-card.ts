import {BadRequestException,ConflictException,ForbiddenException} from '@nestjs/common';
import {createHash} from 'node:crypto';
import type {EntityManager} from 'typeorm';
import {z} from 'zod';
import {ProductEntity} from './entities.js';
import {ProductionCard} from './production.entities.js';
import {ProductionExternalStock} from './production-external-stock.entity.js';
export const manualStockCardInput=z.object({requestId:z.uuid(),stage:z.enum(['semi','blank']),code:z.string().trim().min(1).max(25).refine(v=>!/[\u0000-\u001f\u007f]/.test(v)),nameTr:z.string().trim().min(1).max(127),material:z.enum(['HSS','PM']),unit:z.literal('ADET')}).strict();
export type ManualStockCardInput=z.infer<typeof manualStockCardInput>;
export async function createManualStockCard(m:EntityManager,input:ManualStockCardInput,role:string){
 if(role!=='planlama')throw new ForbiddenException('Stok kartı açmak Planlama yetkisi gerektirir.');
 const parsed=manualStockCardInput.safeParse(input);if(!parsed.success)throw new BadRequestException('Stok kartı alanlarını kontrol edin.');const b=parsed.data;
 const hash=createHash('sha256').update(JSON.stringify({stage:b.stage,code:b.code,nameTr:b.nameTr,material:b.material,unit:b.unit})).digest('hex');
 const old=await m.findOneBy(ProductionCard,{id:b.requestId});if(old){const metadata=JSON.parse(old.dataJson);if(metadata.manualPayloadHash!==hash)throw new ConflictException('Bu kayıt anahtarı başka bir kart için kullanıldı.');return old}
 if(await m.existsBy(ProductEntity,{code:b.code})||await m.existsBy(ProductionCard,{code:b.code})||await m.existsBy(ProductionExternalStock,{code:b.code}))throw new ConflictException('Bu stok kodu mevcut bir kartta kullanılıyor.');
 const card=m.create(ProductionCard,{id:b.requestId,stage:b.stage,code:b.code,nameTr:b.nameTr,material:b.material,unit:b.unit,identityKey:createHash('sha256').update('manual-stock-card:'+b.code.toUpperCase()).digest('hex'),dataJson:JSON.stringify({source:'manual-stock-card',manualPayloadHash:hash,createdAt:new Date().toISOString(),material:b.material}),active:true,revision:1,updatedAt:new Date()});
 await m.save(card);return card;
}
