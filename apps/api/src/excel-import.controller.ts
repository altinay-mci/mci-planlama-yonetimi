import {BadRequestException,Body,Controller,Get,Headers,Post,Res} from '@nestjs/common';
import type {Response} from 'express';
import ExcelJS from 'exceljs';import {z} from 'zod';
import {technicalFields,type Role} from '@mci/core';
import {ExcelImportService} from './excel-import.service.js';
import {ProductService} from './product.service.js';
const fileSchema=z.object({file:z.string().min(1).max(5600000)}).strict();
function parse<T>(schema:z.ZodType<T>,input:unknown):T{const parsed=schema.safeParse(input);if(!parsed.success)throw new BadRequestException('Excel yükleme bilgilerini kontrol edin.');return parsed.data;}
const role=(v:string)=>parse(z.enum(['planlama','arge']),v) as Role;
@Controller('api/excel-import')
export class ExcelImportController{
 constructor(private readonly excel:ExcelImportService,private readonly products:ProductService){}
 @Post('preview') preview(@Body() body:unknown,@Headers('x-pilot-role') header:string){return this.excel.preview(parse(fileSchema,body).file,role(header));}
 @Post('apply') apply(@Body() body:unknown,@Headers('x-pilot-role') header:string){return this.excel.apply(parse(fileSchema.extend({previewHash:z.string().regex(/^[a-f0-9]{64}$/),requestId:z.uuid(),fileName:z.string().trim().min(1).max(200)}),body),role(header));}
 @Get('template') async template(@Res() res:Response){
 const products=await this.products.list({incomplete:'true'},true);const book=new ExcelJS.Workbook();book.creator='MCi';const sheet=book.addWorksheet('Eksik Teknik Bilgiler',{views:[{state:'frozen',ySplit:1}]});sheet.columns=[{key:'code',header:'Üretim Kodu',width:28},...technicalFields.map(f=>({key:f.key,header:f.label,width:29}))];
 for(const p of products.items)sheet.addRow({code:p.code,...p.technical});sheet.getColumn(1).numFmt='@';for(let i=2;i<=technicalFields.length+1;i++)sheet.getColumn(i).numFmt='0.######';sheet.getRow(1).height=32;sheet.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};sheet.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF29333A'}};sheet.autoFilter={from:'A1',to:{row:Math.max(1,sheet.rowCount),column:technicalFields.length+1}};
 const guide=book.addWorksheet('Kullanım');guide.getColumn(1).width=110;for(const text of ['Eksik teknik bilgileri tamamlama','Üretim Kodu değerlerini değiştirmeyin. Ölçü birimi mm’dir.','Yalnız boş teknik alanlar tamamlanır. Dolu alanlar korunur.','Ölçü 0’dan büyük olmalıdır. Boş bırakılan hücreler işlenmez.','Formülleri değer olarak yapıştırın. Başlık satırı ilk satırda kalmalıdır.','Dosyayı .xlsx biçiminde kaydedip Ar-Ge çalışma alanında önizleyin.'])guide.addRow([text]);guide.getRow(1).font={bold:true,size:16};
 res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');res.setHeader('Content-Disposition','attachment; filename="mci-eksik-teknik-bilgiler.xlsx"');await book.xlsx.write(res);res.end();
 }
}
