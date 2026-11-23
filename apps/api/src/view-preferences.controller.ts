import {Controller,Get,Post,Body,Headers,BadRequestException,ForbiddenException,ConflictException} from '@nestjs/common';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {userInfo} from 'node:os';
import {defaultOrderView,validOrderView,upgradeOrderView,type OrderViewPreferences} from '@mci/core';
@Controller('api/view-preferences/order-planning')
export class ViewPreferencesController<T=OrderViewPreferences>{
 protected defaults():T{return defaultOrderView() as unknown as T}
 protected upgrade(v:unknown):unknown{return upgradeOrderView(v)}
 protected validate(v:unknown):v is T{return validOrderView(v)}
 private busy=new Set<string>();
 private async identity(role:string,username?:string,portalId?:string){
  if(role!=='planlama')throw new ForbiddenException('Planlama yetkisi gerekir.');
  if(process.env.MCI_PORTAL_ENABLED==='true'&&portalId&&/^[a-f0-9-]{36}$/i.test(portalId))return {key:'portal:'+portalId,label:username??portalId};
  if(username!==undefined){const c=JSON.parse(await readFile('.local/auth/users.json','utf8').catch(()=>readFile('.local/lan/config.json','utf8')));if(typeof username!=='string'||!c.users.some((u:any)=>u.username===username&&u.active!==false&&(u.roles?.includes('planlama')||['planlama','satis','yonetim'].includes(u.department))))throw new ForbiddenException('Kullanıcı oturumu doğrulanamadı.');return {key:'lan:'+username,label:username}}
  return {key:'local:'+userInfo().username,label:'Yerel kullanıcı'};
 }
 protected file(key:string){return '.local/view-preferences/'+createHash('sha256').update(key).digest('hex')+'.json'}
 private async read(key:string):Promise<{revision:number;preferences:T}>{try{const row=JSON.parse(await readFile(this.file(key),'utf8'));row.preferences=this.upgrade(row.preferences);if(!this.validate(row.preferences)||!Number.isSafeInteger(row.revision))throw Error('Invalid preferences');return row}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {revision:0,preferences:this.defaults()};throw e}}
 @Get() async get(@Headers('x-pilot-role') role:string,@Headers('x-lan-user') username?:string,@Headers('x-mci-user-id') portalId?:string){const identity=await this.identity(role,username,portalId);return {...await this.read(identity.key),owner:identity.label}}
 @Post() async save(@Body() body:any,@Headers('x-pilot-role') role:string,@Headers('x-lan-user') username?:string,@Headers('x-mci-user-id') portalId?:string){
  const identity=await this.identity(role,username,portalId);
  if(!body||Object.keys(body).some(k=>!['revision','preferences'].includes(k))||!Number.isSafeInteger(body.revision)||body.revision<0||!this.validate(body.preferences))throw new BadRequestException('Sütun ayarları geçersiz.');
  if(this.busy.has(identity.key))throw new ConflictException('Görünüm kaydediliyor.');this.busy.add(identity.key);
  try{const old=await this.read(identity.key);if(old.revision!==body.revision)throw new ConflictException('Görünüm başka bir sekmede değişti. Kayıtlı görünümü yeniden yükleyin.');const next={revision:old.revision+1,preferences:body.preferences};await mkdir('.local/view-preferences',{recursive:true});const file=this.file(identity.key);await writeFile(file+'.tmp',JSON.stringify(next));await rename(file+'.tmp',file);return {...next,owner:identity.label}}finally{this.busy.delete(identity.key)}
 }
}
