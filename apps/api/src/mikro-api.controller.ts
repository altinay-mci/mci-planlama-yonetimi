import {BadRequestException,Body,Controller,Get,Headers,Post} from '@nestjs/common';
import {z} from 'zod';
import {settingsSchema} from './mikro-api.model.js';
import {MikroApiService} from './mikro-api.service.js';
@Controller('api/mikro-settings')
export class MikroApiController{
 constructor(private readonly service:MikroApiService){}
 @Get() status(@Headers('x-pilot-role') role:string){return this.service.status(role)}
 @Post() save(@Body() body:unknown,@Headers('x-pilot-role') role:string){const input=settingsSchema.safeParse(body);if(!input.success)throw new BadRequestException('Adres, firma, kullanıcı, yıl ve numara alanlarını kontrol edin.');return this.service.save(input.data,role)}
 @Post('test') test(@Body() body:unknown,@Headers('x-pilot-role') role:string){const input=z.object({revision:z.number().int().positive()}).strict().safeParse(body);if(!input.success)throw new BadRequestException('Önce ayarları kaydedin.');return this.service.test(input.data.revision,role)}
}
