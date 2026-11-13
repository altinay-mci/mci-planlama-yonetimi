import {readFile} from 'node:fs/promises';
import {ConflictException} from '@nestjs/common';
export async function offlineEnabled(){try{return JSON.parse(await readFile('.local/offline/mode.json','utf8')).enabled===true}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return false;throw e}}
export async function requireMikroOnline(){if(await offlineEnabled())throw new ConflictException('Çevrimdışı mod açık. İşlemi yerel bekleyenler listesine kaydedin; Mikro’ya henüz gönderilmez.')}
