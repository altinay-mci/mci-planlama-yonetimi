import {BadRequestException,ConflictException,ForbiddenException,NotFoundException} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import type {EntityManager} from 'typeorm';
import {ChangeEntity} from './entities.js';
import {ProductionCard} from './production.entities.js';
export async function renameStockCard(m:EntityManager,input:{id:string;revision:number;nameTr:string},role:string){
 if(role!=='planlama')throw new ForbiddenException('Stok kartı adını değiştirmek Planlama yetkisi gerektirir.');
 const name=input.nameTr.trim();if(!name||name.length>127||/[\u0000-\u001f\u007f]/.test(name))throw new BadRequestException('Ürün adı 1–127 karakter olmalı.');
 const card=await m.findOneBy(ProductionCard,{id:input.id});if(!card||!['semi','blank'].includes(card.stage))throw new NotFoundException('Yarı mamul veya Blank kartı bulunamadı.');
 if(card.revision!==input.revision)throw new ConflictException('Stok kartı değişti. Listeyi yenileyip yeniden deneyin.');
 if(card.nameTr===name)return card;
 const before=card.nameTr,details=JSON.parse(card.dataJson);details.manualNames={...details.manualNames,tr:true};
 card.nameTr=name;card.dataJson=JSON.stringify(details);card.revision++;card.updatedAt=new Date();await m.save(card);
 await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'STOCK_CARD_NAME_CHANGED',detailsJson:JSON.stringify({cardId:card.id,code:card.code,stage:card.stage,before,after:name,revision:card.revision}),createdAt:new Date()});return card;
}
