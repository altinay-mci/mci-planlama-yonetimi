import {BadRequestException,Controller,Get,Headers,Post,Query} from '@nestjs/common';
import {z} from 'zod';
import {ManagementSalesService} from './management-sales.service.js';
const text=z.string().trim().max(200),schema=z.object({from:z.string().date().optional(),to:z.string().date().optional(),country:text.optional(),city:text.optional(),series:text.optional(),kind:text.optional(),sourcing:text.optional(),mainGroup:text.optional(),subGroup:text.optional(),currency:z.string().regex(/^\d{1,3}$/).optional(),unit:text.optional(),q:text.optional(),page:z.coerce.number().int().min(1).max(100000).optional(),limit:z.coerce.number().int().min(1).max(200).optional(),view:z.enum(['sales','country','city','series','kind','sourcing','groups','product']).optional()}).strict().refine(v=>!v.from||!v.to||v.from<=v.to,'Başlangıç tarihi bitişten sonra olamaz.');
const parse=(value:unknown)=>{const p=schema.safeParse(value);if(!p.success)throw new BadRequestException('Rapor tarihlerini ve filtrelerini kontrol edin.');return p.data};
@Controller('api/management/sales-analysis')
export class ManagementSalesController{
 constructor(private readonly sales:ManagementSalesService){}
 @Get() current(@Query() q:unknown,@Headers('x-mci-department') department:string){return this.sales.current(department,parse(q))}
 @Post('refresh') refresh(@Query() q:unknown,@Headers('x-mci-department') department:string){return this.sales.refresh(department,parse(q))}
}
