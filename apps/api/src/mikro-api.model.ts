import {createHash} from 'node:crypto';
import {z} from 'zod';
export const settingsSchema=z.object({revision:z.number().int().min(0),baseUrl:z.string().trim().transform(v=>v.includes('://')?v:'http://'+v).refine(v=>{try{const u=new URL(v),ip=u.hostname.split('.').map(Number);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash&&['','/'].includes(u.pathname)&&ip.length===4&&ip.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&(ip[0]===10||ip[0]===192&&ip[1]===168||ip[0]===172&&ip[1]>=16&&ip[1]<=31||ip[0]===127)}catch{return false}},'Yerel ağdaki sunucunun HTTP/HTTPS adresini girin.').transform(v=>new URL(v).origin),firmCode:z.string().trim().min(1).max(100),userCode:z.string().trim().min(1).max(50),year:z.coerce.number().int().min(2000).max(2100),firmNo:z.coerce.number().int().min(0).max(9999),branchNo:z.coerce.number().int().min(0).max(9999),password:z.string().max(500).optional(),apiKey:z.string().trim().max(4000).optional()}).strict();
export type MikroSettings=z.infer<typeof settingsSchema>;
export function mikroDate(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function passwordHash(password:string,now=new Date()){return createHash('md5').update(mikroDate(now)+' '+password,'utf8').digest('hex')}
export function loginPayload(s:Omit<MikroSettings,'revision'|'password'|'apiKey'>,secrets:{password:string;apiKey:string},now=new Date()){return {FirmaKodu:s.firmCode,CalismaYili:String(s.year),ApiKey:secrets.apiKey,KullaniciKodu:s.userCode,Sifre:passwordHash(secrets.password,now),FirmaNo:s.firmNo,SubeNo:s.branchNo}}
export function assessLogin(body:unknown):'success'|'failure'|'unknown'{
 if(body===true)return 'success';if(body===false)return 'failure';if(!body||typeof body!=='object')return 'unknown';
 const entries=Object.fromEntries(Object.entries(body).map(([k,v])=>[k.toLowerCase(),v]));
 if(entries.iserror===true||entries.success===false||entries.issuccess===false||typeof entries.statuscode==='number'&&entries.statuscode>=400)return 'failure';
 if(typeof entries.errormessage==='string'&&entries.errormessage.trim())return 'failure';
 if(Array.isArray(entries.result))return entries.result.length===0?'unknown':entries.result.every(r=>assessLogin(r)==='success')?'success':entries.result.some(r=>assessLogin(r)==='failure')?'failure':'unknown';
 if(entries.result&&typeof entries.result==='object')return assessLogin(entries.result);
 if(entries.success===true||entries.issuccess===true||entries.iserror===false&&entries.statuscode===200||entries.result===true)return 'success';
 return 'unknown';
}
export function connectionReadSucceeded(body:unknown):boolean{
 const marker=(v:unknown,depth=0):boolean=>depth>8?false:Array.isArray(v)?v.some(x=>marker(x,depth+1)):Boolean(v&&typeof v==='object'&&((v as Record<string,unknown>).mci_connection_test===1||Object.values(v).some(x=>marker(x,depth+1))));
 return assessLogin(body)==='success'&&marker(body);
}
export function mikroFailureDetail(body:unknown,secrets:string[]){
 const results=body&&typeof body==='object'&&(body as any).result;
 const messages=Array.isArray(results)?results.slice(0,3).map(r=>typeof r?.ErrorMessage==='string'?r.ErrorMessage:'').filter(Boolean):[];
 let detail=messages.join(' · ');for(const secret of [...secrets].filter(Boolean).sort((a,b)=>b.length-a.length))detail=detail.replaceAll(secret,'[GİZLİ]');return detail.replace(/[\u0000-\u001f]/g,' ').slice(0,1200);
}
