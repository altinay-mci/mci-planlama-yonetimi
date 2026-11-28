import {BadRequestException,Body,Controller,Get,Headers,Param,Post,Query} from '@nestjs/common';
import {z} from 'zod';
import {MikroTransferService} from './mikro-transfer.service.js';
@Controller('api/mikro-transfer')
export class MikroTransferController{
 constructor(private readonly service:MikroTransferService){}
 @Get('candidates') candidates(@Headers('x-pilot-role') role:string,@Query('ids') ids?:string){const selected=ids?ids.split(','):undefined;if(selected&&(!selected.length||selected.length>20||selected.some(id=>!z.uuid().safeParse(id).success)))throw new BadRequestException('En fazla 20 geçerli ürün seçin.');return this.service.candidates(role,selected)}
 @Post('card-preview') cardPreview(@Body() body:unknown,@Headers('x-pilot-role') role:string){const value=z.object({cardId:z.uuid()}).strict().safeParse(body);if(!value.success)throw new BadRequestException('Geçerli bir stok kartı seçin.');return this.service.preview({productIds:[],mode:'cards',stockCardId:value.data.cardId},role)}
 @Post('preview') preview(@Body() body:unknown,@Headers('x-pilot-role') role:string){const value=z.object({productIds:z.array(z.uuid()).min(1).max(20).refine(a=>new Set(a.map(s=>s.toLowerCase())).size===a.length),mode:z.enum(['cards','full'])}).strict().safeParse(body);if(!value.success)throw new BadRequestException('1–20 farklı ürün ve aktarım kapsamı seçin.');return this.service.preview(value.data,role)}
 @Post('start') start(@Body() body:unknown,@Headers('x-pilot-role') role:string){const value=z.object({previewId:z.uuid()}).strict().safeParse(body);if(!value.success)throw new BadRequestException('Önizlemeyi yenileyin.');return this.service.start(value.data.previewId,role)}
 @Get('jobs/:id') job(@Param('id') id:string,@Headers('x-pilot-role') role:string){if(!z.uuid().safeParse(id).success)throw new BadRequestException('Geçersiz aktarım kimliği.');return this.service.job(id,role)}
}
