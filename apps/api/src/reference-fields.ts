import {BadRequestException} from '@nestjs/common';
import {productionReferenceFields} from '@mci/core';
export function referenceFields(kind:string,input:Record<string,unknown>={}){
 const result:Record<string,string|number|boolean>={};
 for(const [key,value]of Object.entries(input)){const f=productionReferenceFields[kind]?.find(f=>f.key===key);if(!f)throw new BadRequestException('Desteklenmeyen kart alanı: '+key);
 if(f.type==='boolean'){if(typeof value!=='boolean')throw new BadRequestException(f.label+': Evet/Hayır seçin.');result[key]=value;}
 else if(f.type==='number'||f.type==='select'){if(typeof value!=='number'||!Number.isFinite(value)||(f.integer&&!Number.isInteger(value))||value<(f.min??0)||value>(f.max??1e12)||(f.options&&!f.options.some(o=>o.value===value)))throw new BadRequestException(f.label+': Geçerli değer girin.');result[key]=value;}
 else if(f.type==='date'){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(Date.parse(value))||value<'1753-01-01')throw new BadRequestException(f.label+': Geçerli tarih girin.');result[key]=value;}
 else{if(typeof value!=='string'||value.length>(f.maxLength??127))throw new BadRequestException(f.label+': Alan uzunluğunu kontrol edin.');result[key]=value.trim();}}
 return result;
}
export function readReferenceFields(kind:string,row:any){return Object.fromEntries((productionReferenceFields[kind]??[]).filter(f=>row[f.key]!==undefined).map(f=>[f.key,f.type==='boolean'?Boolean(Number(row[f.key])):f.type==='number'||f.type==='select'?Number(row[f.key]):f.type==='date'?String(row[f.key]??'').slice(0,10):String(row[f.key]??'')]));}
