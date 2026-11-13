import {DataSource} from 'typeorm';
import {ProductEntity} from './entities.js';
import {Controller,Get,Query} from '@nestjs/common';
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
@Controller('api/mikro-import')
export class MikroImportController{
 constructor(private readonly data:DataSource){}
 private cache:any=null;private modified=0;
 private async report(){const file=resolve('.local/mikro-api/import-status.json');try{const modified=(await stat(file)).mtimeMs;if(!this.cache||this.modified!==modified){this.cache=JSON.parse(await readFile(file,'utf8'));this.modified=modified}return this.cache}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {summary:null,issues:[],conflicts:{}};throw e}}
 @Get() async status(){const r=await this.report();return {summary:r.summary,conflicts:r.conflicts,categories:Object.fromEntries((r.issues as any[]).reduce((m,i)=>(m.set(i.category,(m.get(i.category)??0)+1),m),new Map<string,number>()))}}
 @Get('issues') async issues(@Query('q') q='',@Query('category') category='',@Query('page') pageText='1'){const r=await this.report(),page=Math.max(1,Math.min(100000,Number(pageText)||1)),text=q.slice(0,200).toLocaleLowerCase('tr-TR');const escaped=q.trim().slice(0,200).replace(/[!%_\[\]]/g,'!const rows=(r.issues as any[]).filter');const matched=text?await this.data.getRepository(ProductEntity).createQueryBuilder('p').select('p.code','code').where("(JSON_VALUE(p.dataJson,'$.orderCode') LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.shortCode') LIKE :q ESCAPE '!')",{q:'%'+escaped+'%'}).getRawMany():[];const codes=new Set(matched.map(p=>p.code));const rows=(r.issues as any[]).filter(i=>(!category||category===i.category)&&(!text||codes.has(i.code)||(i.code+' '+i.message).toLocaleLowerCase('tr-TR').includes(text)));return {items:rows.slice((page-1)*50,page*50),total:rows.length,page,limit:50}}
}
