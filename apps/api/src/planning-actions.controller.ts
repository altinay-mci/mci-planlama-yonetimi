import {Body,Controller,Get,Headers,Post,BadRequestException} from '@nestjs/common';import {z} from 'zod';import {PlanningActionsService} from './planning-actions.service.js';
@Controller('api/planning-actions')
export class PlanningActionsController{
 constructor(private readonly service:PlanningActionsService){}
 @Get() current(@Headers('x-pilot-role') role:string,@Headers('x-lan-user') user?:string){return this.service.current(role,user)}
 @Post('refresh') refresh(@Headers('x-pilot-role') role:string,@Headers('x-lan-user') user?:string){return this.service.refresh(role,user)}
 @Post('read') read(@Body() body:unknown,@Headers('x-pilot-role') role:string,@Headers('x-lan-user') user?:string){const p=z.object({ids:z.array(z.uuid()).max(200)}).strict().safeParse(body);if(!p.success)throw new BadRequestException('Geçersiz bildirim.');return this.service.readNotifications(p.data.ids,role,user)}
}
