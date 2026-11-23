import {createHmac} from 'node:crypto';
import {BadRequestException,ForbiddenException} from '@nestjs/common';

export const sharedMikroEnabled=()=>process.env.MCI_PORTAL_ENABLED==='true';
async function bridge(operation:'status'|'read'|'production-request',data:unknown){
 const origin=new URL(process.env.MCI_MAIN_ORIGIN??'http://127.0.0.1:5091');
 if(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'||origin.username||origin.password)throw new Error('Ortak bağlantı yalnız yerel ana uygulamayı kullanır.');
 const secret=process.env.MCI_PORTAL_SECRET;if(!secret||secret.length<32)throw new Error('Portal anahtarı eksik.');
 const path='/internal/planning-mikro/'+operation,body=JSON.stringify(data),time=String(Math.floor(Date.now()/1000));
 const signature=createHmac('sha256',secret).update('planning-read\n'+time+'\n'+path+'\n'+body).digest('hex');
 const response=await fetch(origin.origin+path,{method:'POST',headers:{'Content-Type':'application/json','X-Mci-Time':time,'X-Mci-Bridge':signature},body,redirect:'error',signal:AbortSignal.timeout(30000)});
 const result=await response.json().catch(()=>({}));if(!response.ok)throw new BadRequestException(result.title||result.message||'Ana uygulamanın Mikro bağlantısına ulaşılamadı.');return result;
}
type SharedStatus={shared:true;readOnly:boolean;transferEnabled:boolean;mode:string;passwordSet:boolean;apiKeySet:boolean;updatedAt:string|null;lastTest:null;settings:{revision:number;baseUrl:string;firmCode:string;userCode:string;year:number;firmNo:number;branchNo:number}};
export const sharedMikroStatus=():Promise<SharedStatus>=>bridge('status',{});
export async function sharedMikroSession<T>(revision:number|undefined,work:(client:{revision:number;call:(method:string,payload:Record<string,unknown>)=>Promise<any>;read:(sql:string)=>Promise<any[]>})=>Promise<T>){
 const status=await sharedMikroStatus(),current=status.settings.revision;
 if(revision!==undefined&&revision!==current)throw new BadRequestException('Bağlantı değişti. Yeniden önizleyin.');
 const call=async(method:string,payload:Record<string,unknown>)=>{
  if(method==='UretimTalepKaydetV2'&&status.transferEnabled&&process.env.MCI_PLANNING_TEST_TRANSFER==='true')return bridge('production-request',{revision:current,payload});
  if(method!=='SqlVeriOkuV2'||typeof payload.SQLSorgu!=='string'||Object.keys(payload).some(k=>k!=='SQLSorgu'))throw new ForbiddenException('Bu aşamada Mikro’ya yazma işlemleri kapalı.');
  return bridge('read',{revision:current,sql:payload.SQLSorgu});
 };
 const read=async(sql:string)=>{const result=await call('SqlVeriOkuV2',{SQLSorgu:sql});return result.result.flatMap((r:any)=>(r.Data??[]).flatMap((d:any)=>d.SQLResult1??[]));};
 if((await read('SELECT DB_NAME() AS databaseName'))[0]?.databaseName!=='MikroDesktop_SBACNC_TEST')throw new BadRequestException('Test veritabanı doğrulanamadı.');
 return work({revision:current,call,read});
}
