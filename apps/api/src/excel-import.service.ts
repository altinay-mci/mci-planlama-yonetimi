import {BadRequestException,ConflictException,ForbiddenException,Injectable} from '@nestjs/common';
import {DataSource,EntityManager} from 'typeorm';
import {createHash,randomUUID} from 'node:crypto';
import ExcelJS from 'exceljs';
import {technicalFields,type Role} from '@mci/core';
import {ProductEntity,ChangeEntity,BatchEntity} from './entities.js';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const norm=(s:string)=>s.replace(/ı/g,'i').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
type Change={field:string;before:null;after:number};
type ImportRow={row:number;code:string;status:'ready'|'skip'|'error';message:string;changes:Change[];retained:string[];productId?:string;revision?:number};
function checkArchive(buffer:Buffer){
 if(buffer.length>4*1024*1024||buffer.length<22||buffer.readUInt32LE(0)!==0x04034b50)throw new BadRequestException('En fazla 4 MB boyutunda .xlsx dosyası seçin.');
 let end=-1;for(let i=buffer.length-22;i>=Math.max(0,buffer.length-65557);i--)if(buffer.readUInt32LE(i)===0x06054b50){end=i;break}
 if(end<0)throw new BadRequestException('Excel arşivi okunamadı.');const count=buffer.readUInt16LE(end+10);let cursor=buffer.readUInt32LE(end+16),size=0;if(count>1500)throw new BadRequestException('Excel dosyası çok karmaşık.');
 for(let i=0;i<count;i++){if(cursor+46>buffer.length||buffer.readUInt32LE(cursor)!==0x02014b50)throw new BadRequestException('Excel arşivi geçersiz.');size+=buffer.readUInt32LE(cursor+24);cursor+=46+buffer.readUInt16LE(cursor+28)+buffer.readUInt16LE(cursor+30)+buffer.readUInt16LE(cursor+32);if(size>64*1024*1024)throw new BadRequestException('Excel içeriği çok büyük.');}
}
function cellValue(cell:ExcelJS.Cell){const v=cell.value;if(v&&typeof v==='object')throw new Error('Formül, bağlantı veya özel hücre yerine düz değer kullanın.');return v;}
function measurement(v:unknown){if(v===null||v===undefined||v==='')return null;if(typeof v==='number'){if(Number.isFinite(v)&&v>0&&v<=100000)return v;throw new Error('Ölçü 0’dan büyük ve en fazla 100000 olmalı.');}const text=String(v).trim().replace(',','.');if(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text))throw new Error('Ölçü alanında sayı kullanın; binlik ayırıcı kullanmayın.');const n=Number(text);if(!Number.isFinite(n)||n<=0||n>100000)throw new Error('Ölçü 0’dan büyük ve en fazla 100000 olmalı.');return n;}
@Injectable()
export class ExcelImportService{
 constructor(private readonly data:DataSource){}
 private authorize(role:Role){if(role!=='arge')throw new ForbiddenException('Teknik ölçü yüklemek için Ar-Ge çalışma alanına geçin.');}
 async preview(file:string,role:Role,m=this.data.manager){
 this.authorize(role);if(!/^[A-Za-z0-9+/]+={0,2}$/.test(file)||file.length>5600000)throw new BadRequestException('Excel dosyası geçersiz veya çok büyük.');const buffer=Buffer.from(file,'base64');checkArchive(buffer);
 const book=new ExcelJS.Workbook();try{await book.xlsx.load(buffer as any)}catch{throw new BadRequestException('Excel dosyası açılamadı. .xlsx olarak kaydedip tekrar deneyin.');}
 const sheet=book.worksheets.find(s=>s.state==='visible');if(!sheet||sheet.rowCount<2||sheet.rowCount>20001||sheet.columnCount>200)throw new BadRequestException('İlk görünür sayfada başlık ve 1–20000 veri satırı bulunmalı; en fazla 200 sütun olabilir.');
 const columns=new Map<string,number>();const aliases=new Map<string,string>([['uretimkodu','code'],['urunkodu','code'],['code','code']]);for(const f of technicalFields){aliases.set(norm(f.key),f.key);aliases.set(norm(f.label),f.key)}
 sheet.getRow(1).eachCell((cell,index)=>{const key=aliases.get(norm(cell.text));if(key){if(columns.has(key))throw new BadRequestException('Aynı alanı belirten birden fazla sütun var: '+cell.text);columns.set(key,index)}});
 if(!columns.has('code')||![...columns.keys()].some(k=>k!=='code'))throw new BadRequestException('Üretim Kodu ve en az bir teknik ölçü sütunu (L1, L2, L3, P, DK, D2, SW) gerekli.');
 const products=await m.find(ProductEntity);const byCode=new Map(products.map(p=>[p.code.toUpperCase(),p]));const seen=new Set<string>(),rows:ImportRow[]=[];
 for(let index=2;index<=sheet.rowCount;index++){const excelRow=sheet.getRow(index);if(![...columns.values()].some(c=>excelRow.getCell(c).value!==null))continue;const row:ImportRow={row:index,code:'',status:'skip',message:'',changes:[],retained:[]};rows.push(row);
 try{const raw=cellValue(excelRow.getCell(columns.get('code')!));if(typeof raw==='number'&&!Number.isSafeInteger(raw))throw new Error('Ürün kodunu metin olarak yazın.');row.code=String(raw??'').trim();if(!row.code)throw new Error('Üretim kodu boş.');const key=row.code.toUpperCase();if(seen.has(key))throw new Error('Dosyada bu ürün kodu birden fazla satırda var.');seen.add(key);const product=byCode.get(key);if(!product)throw new Error('Ürün sistemde bulunamadı. Bu işlem yeni ürün oluşturmaz.');row.productId=product.id.toLowerCase();row.revision=product.revision;const details=JSON.parse(product.dataJson);
 for(const f of technicalFields){const column=columns.get(f.key);if(!column)continue;const value=measurement(cellValue(excelRow.getCell(column)));if(value===null)continue;if(details.technical?.[f.key]!==null&&details.technical?.[f.key]!==undefined&&details.technical?.[f.key]!==''){row.retained.push(f.key);continue}row.changes.push({field:f.key,before:null,after:value})}
 row.status=row.changes.length?'ready':'skip';row.message=row.changes.length?row.changes.length+' eksik alan tamamlanacak.':'Doldurulacak boş alan yok.';if(row.retained.length)row.message+=' Dolu alanlar korundu: '+row.retained.join(', ');
 }catch(e){row.status='error';row.changes=[];row.message=(e as Error).message;}}
 if(!rows.length)throw new BadRequestException('Dosyada ürün satırı bulunamadı.');
 const counts={total:rows.length,ready:rows.filter(r=>r.status==='ready').length,skip:rows.filter(r=>r.status==='skip').length,error:rows.filter(r=>r.status==='error').length};
 return {rows,counts,blocked:counts.error>0||counts.ready===0,hash:hash({file:hash(file),rows}),fileHash:hash(file),sheet:sheet.name};
 }
 async apply(input:{file:string;previewHash:string;requestId:string;fileName:string},role:Role){
 this.authorize(role);return this.data.transaction(async m=>{const lock=await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");if(lock[0].result<0)throw new ConflictException('Başka bir kayıt işlemi sürüyor.');const payloadHash=hash({file:input.file,previewHash:input.previewHash,kind:'technical-excel'});const previous=await m.findOneBy(BatchEntity,{id:input.requestId});if(previous){if(previous.payloadHash!==payloadHash)throw new ConflictException('İşlem anahtarı farklı dosyada kullanılmış.');return JSON.parse(previous.resultJson)}
 const preview=await this.preview(input.file,role,m);if(preview.hash!==input.previewHash)throw new ConflictException('Dosya veya ürünler önizlemeden sonra değişti. Yeniden önizleyin.');if(preview.blocked)throw new BadRequestException('Dosyadaki hataları düzeltin; hiçbir kayıt değiştirilmedi.');let fields=0;
 for(const row of preview.rows.filter(r=>r.status==='ready')){const p=await m.findOneByOrFail(ProductEntity,{id:row.productId});const details=JSON.parse(p.dataJson);details.technical??={};for(const change of row.changes){details.technical[change.field]=change.after;fields++}p.dataJson=JSON.stringify(details);p.revision++;p.updatedAt=new Date();await m.save(p);await m.insert(ChangeEntity,{id:randomUUID(),productId:p.id,role,action:'EXCEL_TECHNICAL_COMPLETED',detailsJson:JSON.stringify({fileName:input.fileName,fileHash:preview.fileHash,sheet:preview.sheet,row:row.row,changes:row.changes}),createdAt:new Date()});}
 const result={updated:preview.counts.ready,fields,skipped:preview.counts.skip};await m.save(m.create(BatchEntity,{id:input.requestId,payloadHash,resultJson:JSON.stringify(result),createdAt:new Date()}));return result;});
 }
}
