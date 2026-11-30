import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { catalogTapNames,coolingOptions, technicalFields, type Role, type SchemeConfig } from '@mci/core';
import {stockCardReferences} from './stock-card-references.js';
import { ProductService } from './product.service.js';

const groupSchema = z.object({ schemeId: z.uuid(), kind: z.enum(['standard', 'special']), procurementType:z.enum(['manufactured','purchased']).optional(), selections: z.record(z.string().max(32), z.array(z.string().max(100)).max(300)), diameters: z.array(z.string().max(100)).min(1).max(1000), cooling: z.enum(['EXTERNAL', 'ICA', 'ICAR', 'ICR']), direction: z.enum(['RIGHT', 'LEFT']) }).strict();
const customerGroupSchema=groupSchema.extend({customerName:z.string().trim().max(200).optional(),diameterPitches:z.array(z.object({diameter:z.string().min(1).max(100),pitch:z.string().min(1).max(100)}).strict()).min(1).max(1000).optional()}).superRefine((group,context)=>{if(group.kind==='special'&&!group.customerName)context.addIssue({code:'custom',path:['customerName'],message:'Özel ürün için müşteri adı gerekli.'})});
const previewSchema = z.object({ groups: z.array(customerGroupSchema).min(1).max(20) }).strict();
const generateSchema = previewSchema.extend({ requestId: z.uuid() }).strict();
const filterSchema = z.object({ batchId:z.uuid().optional(), q: z.string().max(200).optional(), kind: z.enum(['all', 'standard', 'special']).default('all'), active: z.enum(['all', 'active', 'inactive']).default('all'), incomplete: z.enum(['true', 'false']).default('false'), page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) }).strict();
const measurement = z.number().finite().positive().max(100000).nullable();
const technicalSchema = z.object({ L1: measurement.optional(), L2: measurement.optional(), L3: measurement.optional(), P: measurement.optional(), DK: measurement.optional(), D2: measurement.optional(), SW: measurement.optional() }).strict();
const stockCardSchema=z.object({unit1Name:z.string().trim().min(1).max(10),mainGroupCode:z.string().trim().max(25),sendToWeb:z.boolean()}).strict();
const patchSchema = z.object({procurementType:z.enum(['manufactured','purchased']).optional(),nameTr:z.string().trim().min(1).max(127).optional(),nameEn:z.string().trim().max(127).optional(), revision: z.number().int().positive(), features: z.record(z.string().max(32), z.string().max(100)).optional(), technical: technicalSchema.optional(), baseCode: z.string().regex(/^[A-Za-z0-9.,]{3,70}$/).optional(), active: z.boolean().optional(),customerName:z.string().trim().min(1).max(200).optional(),stockCard:stockCardSchema.optional(),customerGroupCode:z.string().trim().max(25).optional(),manufacturerCode:z.string().trim().max(25).optional() }).strict();
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestException({ message: 'Girdi alanlarını kontrol edin.', errors: result.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
  return result.data;
}
function role(value: unknown): Role { return parse(z.enum(['planlama', 'arge']), value); }

@Controller('api')
export class AppController {
  constructor(private readonly products: ProductService) {}
  @Get('stock-card/references') stockCardReferences(){return stockCardReferences;}
  @Get('health') health() { return this.products.health(); }
  @Get('metadata') async metadata() {
    return { schemes: await this.products.schemes(), coolingOptions, technicalFields, pilotLocal: true, ...await this.products.importStatus() };
  }
  @Get('reports/pdm') pdmReport(){return this.products.pdmReport();}
  @Post('schemes') saveScheme(@Body() body: unknown, @Headers('x-pilot-role') header: string) {
    const input = parse(z.object({ config: z.unknown(), groupId: z.uuid().optional() }).strict(), body);
    return this.products.saveScheme(input.config as SchemeConfig, role(header), input.groupId);
  }
  @Post('schemes/:id/activate') activate(@Param('id') id: string, @Headers('x-pilot-role') header: string) {
    return this.products.activateScheme(parse(z.uuid(), id), role(header));
  }
  @Get('products') list(@Query() query: unknown) { return this.products.list(parse(filterSchema, query)); }
  @Get('products/export') async export(@Query() query: unknown, @Res() response: Response) {
    const filters = parse(filterSchema, query);
    const [result, schemes] = await Promise.all([this.products.list(filters, true), this.products.schemes()]);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'MCi'; workbook.created = new Date();
    const sheet = workbook.addWorksheet('Ürünler', { views: [{ state: 'frozen', ySplit: 1 }] });
    const baseColumns = [
      ['code','Üretim Kodu'], ['articleCode','Kısa Article Kod'], ['shortCode','Kısa İsmi'], ['diameterCode','Çap Kodu'], ['orderCode','Sipariş Kodu'], ['nameTr','YENİ AD'],
      ['familyLabel','Katalog Serisi'], ['mainGroupCode','Ana Grup Kodu'], ['mainGroupName','Ana Grup Adı'], ['coating','Kaplama'], ['hole','Delik Tipi'], ['tap','Kılavuz Tipi'], ['productGroup','Ürün Grubu'], ['direction','Kesme Yönü'], ['coolingLabel','Soğutma'],
      ['mainGroup','Ürün Ana Grup Kodu'], ['series','Katalog Tipi Kodlama'], ['flute','Kanal Kodu'], ['thread','Diş Kodu'], ['coatingCode','Kaplama Kodu'], ['form','Form'], ['blank','Blank Tipi'], ['tolerance','Tolerans'], ['threadSystem','Diş Tipi'], ['size','Nominal Çap / Diş Ölçüsü'],
      ...technicalFields.map(f => [f.key, f.label]), ['familyEn','Product Family'], ['nameEn','Product Name'], ['coatingEn','Coating'], ['holeEn','Hole Type'], ['tapEn','Tap Type'], ['productGroupEn','Product Group'], ['directionEn','Cutting Direction'], ['coolingEn','Cooling'], ['toolType','Tool Type'],
      ['kindLabel','Ürün Türü'], ['activeLabel','Durum'], ['missingFields','Eksik Bilgiler'], ['schemeName','Algoritma'], ['schemeVersion','Algoritma Sürümü'], ['createdAt','Oluşturulma'], ['updatedAt','Son Güncelleme'], ['revision','Kayıt Sürümü'], ['featuresJson','Tüm Özellik Kimlikleri'],['customerName','Müşteri Adı'],['customerGroupCode','Müşteri Grup Kodu'],['manufacturerCode','Üretici Kodu'],['stockUnit1','Birim Adı 1'],['stockMainGroupCode','Stok Ana Grup Kodu'],['stockMainGroupName','Stok Ana Grup Adı'],['stockSendToWeb','Web Sayfasına Gönderilecek'],
    ];
    // Yeni algoritmalardaki özel bileşenler de dışa aktarılır.
    const customKeys = [...new Set(schemes.flatMap(s => s.config.components.map(c => c.key)))];
    baseColumns.push(...customKeys.map(k => [`custom_${k}`, `Özellik: ${k}`]));
    sheet.columns = baseColumns.map(([key, header]) => ({ key, header, width: ['nameTr','nameEn'].includes(key) ? 70 : 23 }));
    for (const p of result.items) {
      const s = schemes.find(s => s.id === p.schemeId)!;
      const code = (key: string) => { const c = s.config.components.find(c => c.key === key); return c?.fixed ?? c?.options?.find(o => (o.id ?? o.code) === p.features[key])?.code ?? p.features[key] ?? ''; };
      const label = (key: string, en = false) => { const c = s.config.components.find(c => c.key === key); const o = c?.options?.find(o => (o.id ?? o.code) === p.features[key]); return en ? o?.en ?? o?.label ?? c?.fixed ?? '' : o?.label ?? c?.fixed ?? ''; };
      const flute = code('flute');
      const catalogNames=catalogTapNames(s.config,p.kind,p.features);
      const tap = catalogNames?.tr??(flute === '8' ? 'Yağ Kanallı Ovalama Kılavuzu' : flute === '7' ? 'Ovalama Kılavuz' : 'Makine Kılavuzu');
      const tapEn = catalogNames?.en??(flute === '8' ? 'Fluteless Taps with Oil Groove' : flute === '7' ? 'Fluteless Taps' : 'Machine Taps');
      const hole = flute === '4' ? 'Kör Delik' : flute === '6' ? 'Açık Delik' : 'Açık-Kör Delik';
      const holeEn = flute === '4' ? 'Blind' : flute === '6' ? 'Through' : 'Through-blind';
      const cooling = coolingOptions.find(c => c.code === p.cooling)!;
      const row=sheet.addRow({ ...p, ...p.technical,stockUnit1:p.stockCard?.unit1Name??'ADET',stockMainGroupCode:p.stockCard?.mainGroupCode??'',stockMainGroupName:p.stockCard?.mainGroupName??'',stockSendToWeb:p.stockCard?.sendToWeb===undefined?'':p.stockCard.sendToWeb?'Evet':'Hayır', mainGroupCode: code('series') === '6' ? '01.01' : code('series') === '7' ? '01.02' : '', mainGroupName: code('series') === '6' ? 'HC Serisi' : code('series') === '7' ? 'SP Serisi' : '',
        hole,tap,productGroup:'Kılavuz',direction:p.features.direction === 'LEFT' ? 'Sol Yön' : 'Sağ Yön',coolingLabel:cooling.label,
        mainGroup:code('mainGroup'),series:code('series'),flute,thread:code('thread'),coatingCode:code('coating'),form:label('form'),tolerance:label('tolerance'),threadSystem:s.config.threadSystem,
        familyEn:`${s.config.threadSystem} ${label('flute',true)}`,coatingEn:code('coating') === '0' ? 'Bright Finish' : label('coating',true),holeEn,tapEn,productGroupEn:'Tap',directionEn:p.features.direction === 'LEFT' ? 'Left-Hand' : 'Right-Hand',coolingEn:cooling.en,toolType:label('flute',true),
        kindLabel:p.kind === 'standard' ? 'Standart' : 'Özel',activeLabel:p.active ? 'Aktif' : 'Pasif',missingFields:p.missing.join(', '),featuresJson:JSON.stringify(p.features), ...Object.fromEntries(customKeys.map(k => [`custom_${k}`,label(k)])),
      });
      if(p.mikroImport?.userFields&&!p.mikroImport.featuresEdited){const u=p.mikroImport.userFields;const mapping:Record<string,string>={familyLabel:"Katalog_serisi",coating:"Kaplama",hole:"Delik_Tipi",tap:"Kilavuz_Tipi",productGroup:"Urun_Grubu",direction:"Kesme_Yonu",coolingLabel:"Sogutma",mainGroup:"Urun_Ana_Grup_Kodu",series:"Katalog_Tipi_Kodlama",flute:"Kanal_Kodu",thread:"Dis_Kodu",coatingCode:"Kaplama_Kodu",form:"Form",blank:"Blank_Tipi",tolerance:"Tolerans",threadSystem:"Dis_Tipi",familyEn:"Product_Family",coatingEn:"Coating",holeEn:"Hole_Type",tapEn:"Tap_Type",productGroupEn:"Product_Group",directionEn:"Cutting_Direction",coolingEn:"Cooling",toolType:"Tool_Type"};for(const [key,column]of Object.entries(mapping))row.getCell(key).value=String(u[column]??"");}
      if(p.source&&!p.source.featuresEdited){
        for(let i=0;i<41;i++)row.getCell(baseColumns[i][0]).value=p.source.values[i]??null;
        for(const key of ['code','articleCode','shortCode','diameterCode','orderCode','nameTr','nameEn'] as const)row.getCell(key).value=p[key];
        for(const field of technicalFields)row.getCell(field.key).value=p.technical[field.key]??null;
      }
    }
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF193244' } };
    sheet.getRow(1).height = 30;
    sheet.autoFilter = { from: 'A1', to: { row: Math.max(1,sheet.rowCount), column: baseColumns.length } };
    response.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    response.setHeader('Content-Disposition','attachment; filename="mci-products.xlsx"');
    await workbook.xlsx.write(response); response.end();
  }
  @Get('products/:id') detail(@Param('id') id: string) { return this.products.detail(parse(z.uuid(), id)); }
  @Post('generation/preview') preview(@Body() body: unknown, @Headers('x-pilot-role') header: string) {
    return this.products.preview(parse(previewSchema, body).groups, role(header));
  }
  @Post('generation/create') create(@Body() body: unknown, @Headers('x-pilot-role') header: string) {
    const input = parse(generateSchema, body); return this.products.create(input.groups, input.requestId, role(header));
  }
  @Patch('products/:id') update(@Param('id') id: string, @Body() body: unknown, @Headers('x-pilot-role') header: string) {
    const { revision, ...patch } = parse(patchSchema, body);
    return this.products.update(parse(z.uuid(), id), revision, patch, role(header));
  }
  @Delete('products/:id') remove(@Param('id') id:string,@Body() body:unknown,@Headers('x-pilot-role') header:string){
    const input=parse(z.object({revision:z.number().int().positive()}).strict(),body);
    return this.products.remove(parse(z.uuid(),id),input.revision,role(header));
  }
}
