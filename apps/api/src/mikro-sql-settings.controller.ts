import {BadRequestException,Body,Controller,Get,Headers,Post} from '@nestjs/common';
import {z} from 'zod';
import {mikroSqlSettings} from './mikro-sql-settings.js';
@Controller('api/mikro-sql-settings')
export class MikroSqlSettingsController{
 @Get() status(@Headers('x-pilot-role') role:string){return mikroSqlSettings.status(role);}
 @Post() save(@Body() body:unknown,@Headers('x-pilot-role') role:string){return mikroSqlSettings.save(body,role);}
 @Post('test') test(@Body() body:unknown,@Headers('x-pilot-role') role:string){const input=z.object({revision:z.number().int().nonnegative()}).strict().safeParse(body);if(!input.success)throw new BadRequestException('Önce SQL ayarlarını kaydedin.');return mikroSqlSettings.test(input.data.revision,role);}
}
