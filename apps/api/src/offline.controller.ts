import {Controller,Get,Post,Body,Headers,BadRequestException} from '@nestjs/common';
import {z} from 'zod';
import {OfflineService} from './offline.service.js';
const amount=z.number().int().positive().max(100000000),code=z.string().min(1).max(100),guid=z.string().uuid();
const editCommon={id:guid,job:code,reason:z.string().trim().min(3).max(250)};
const edit=z.discriminatedUnion('kind',[z.object({...editCommon,kind:z.literal('receipt'),completed:z.number().int().min(0).max(100000000),defective:z.number().int().min(0).max(100000000)}).strict(),z.object({...editCommon,kind:z.literal('material'),code,quantity:z.number().positive().max(100000000)}).strict()]);
const input=z.discriminatedUnion('kind',[
 z.object({id:guid,kind:z.literal('work-order'),payload:z.object({materialSelections:z.array(z.object({recipeId:guid,option:z.number().int().min(0).max(5)}).strict()).max(100).optional(),materialRevision:z.string().regex(/^[a-f0-9]{64}$/).optional(),code,quantity:amount,date:z.string().date(),due:z.string().date(),planningNote:z.string().trim().max(40),allowNoNeed:z.boolean(),quantities:z.record(code,z.number().int().min(0).max(100000000))}).strict()}).strict(),
 z.object({id:guid,kind:z.literal('transfer'),payload:z.object({productIds:z.array(guid).min(1).max(20),mode:z.enum(['cards','full'])}).strict()}).strict(),
 z.object({id:guid,kind:z.literal('edit'),payload:edit,baseline:z.object({code:z.string().optional(),quantity:z.number().nonnegative().optional(),completed:z.number().int().nonnegative().optional(),defective:z.number().int().nonnegative().optional()}).strict()}).strict(),
 z.object({id:guid,kind:z.literal('close'),payload:z.object({job:code}).strict(),baseline:z.object({completed:z.number().nonnegative()}).strict()}).strict()
]);
@Controller('api/offline')
export class OfflineController{
 constructor(private readonly service:OfflineService){}
 @Get('mode') mode(){return this.service.mode()}
 @Post('mode') setMode(@Body() b:unknown,@Headers('x-pilot-role') r:string){const p=z.object({enabled:z.boolean()}).strict().safeParse(b);if(!p.success)throw new BadRequestException('Mod seçin.');return this.service.setMode(p.data.enabled,r)}
 @Get('queue') list(@Headers('x-pilot-role') r:string){return this.service.list(r)}
 @Post('queue') enqueue(@Body() b:unknown,@Headers('x-pilot-role') r:string){const p=input.safeParse(b);if(!p.success)throw new BadRequestException('Yerel taslak alanlarını kontrol edin.');return this.service.enqueue(p.data,r)}
 @Post('prepare') prepare(@Body() b:unknown,@Headers('x-pilot-role') r:string){return this.service.prepare(this.id(b),r)}
 @Post('confirm') confirm(@Body() b:unknown,@Headers('x-pilot-role') r:string){return this.service.confirm(this.id(b),r)}
 @Post('cancel') cancel(@Body() b:unknown,@Headers('x-pilot-role') r:string){return this.service.cancel(this.id(b),r)}
 @Post('reconcile') reconcile(@Body() b:unknown,@Headers('x-pilot-role') r:string){return this.service.reconcile(this.id(b),r)}
 private id(b:unknown){const p=z.object({id:guid}).strict().safeParse(b);if(!p.success)throw new BadRequestException('Yerel kayıt seçin.');return p.data.id}
}
