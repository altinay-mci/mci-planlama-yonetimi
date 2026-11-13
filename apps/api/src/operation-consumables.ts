import {BadRequestException} from '@nestjs/common';
import {EntityManager} from 'typeorm';
import {ProductionConsumable} from './production-consumable.entity.js';
export type ConsumableUse={consumableId:string;quantity:number;unitIndex:number};
export function consumableValue(row:ProductionConsumable){return {id:row.id.toLowerCase(),code:row.code,name:row.name,accountCode:row.accountCode,category:'Sarf Malzeme',active:row.active,units:JSON.parse(row.unitsJson)};}
export async function validateConsumables(lines:ConsumableUse[],m:EntityManager){
 if(lines.length>50)throw new BadRequestException('Bir operasyona en fazla 50 sarf malzemesi eklenebilir.');
 const catalog=lines.length?await m.find(ProductionConsumable):[];const seen=new Set<string>();
 return lines.map(line=>{const id=line.consumableId.toLowerCase();const row=catalog.find(c=>c.id.toLowerCase()===id);const units=row?JSON.parse(row.unitsJson):[];
 if(!row||!row.active)throw new BadRequestException('Seçilen sarf malzemesi aktif katalogda bulunamadı.');
 if(seen.has(id))throw new BadRequestException('Aynı operasyona aynı sarf malzemesi iki kez eklenemez.');seen.add(id);
 if(!units.some((u:any)=>u.index===line.unitIndex&&u.name.trim()&&u.factor>0))throw new BadRequestException(row.code+': geçerli stok birimi seçin.');
 if(!Number.isFinite(line.quantity)||line.quantity<=0||line.quantity>1000000||Math.abs(line.quantity-Number(line.quantity.toFixed(9)))>=1e-12)throw new BadRequestException(row.code+': sarf miktarını kontrol edin.');
 return {consumableId:id,quantity:line.quantity,unitIndex:line.unitIndex};});
}
