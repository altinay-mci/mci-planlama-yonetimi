import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {loginPayload,assessLogin} from '../apps/api/dist/mikro-api.model.js';
export const sqlText=value=>"N'"+String(value).replaceAll("'","''")+"'";
export async function mikroTestClient(){
 const store=JSON.parse(await readFile('.local/mikro-api/settings.json','utf8'));
 if(store.settings.firmCode!=='SBACNC_TEST'||new URL(store.settings.baseUrl).origin!=='http://192.168.1.184:8094')throw Error('Bu test yalnız 192.168.1.184:8094 / SBACNC_TEST hedefi için hazırlanmıştır.');
 const p=spawnSync('pwsh.exe',['-NoProfile','-NonInteractive','-File','scripts/mikro-secrets.ps1','-Mode','Unprotect'],{input:store.cipher,encoding:'utf8',windowsHide:true});if(p.status!==0)throw Error('Mikro gizli bilgi deposu açılamadı.');
 const secrets=JSON.parse(p.stdout),settings=store.settings;
 function scrub(value){let text=JSON.stringify(value);for(const secret of [secrets.password,secrets.apiKey,loginPayload(settings,secrets).Sifre])if(secret)text=text.replaceAll(secret,'[GİZLİ]');return JSON.parse(text)}
 async function call(method,extra){
  if(!['SqlVeriOkuV2','StokKaydetV2','KayitKaydetV2','UrunReceteKaydetV2','UrunRotaKaydetV2','UrunReceteSilV2','UrunRotaSilV2'].includes(method))throw Error('Bu uç test kapsamının dışında.');
  if(method==='SqlVeriOkuV2'&&(!/^SELECT\b/i.test(extra.SQLSorgu?.trim()??'')||/;|--|\/\*|\b(INSERT|UPDATE|DELETE|DROP|ALTER|EXEC|INTO|MERGE|TRUNCATE)\b/i.test(extra.SQLSorgu)))throw Error('Yalnız salt okunur SELECT sorgusu kullanılabilir.');
  const response=await fetch(settings.baseUrl+'/Api/APIMethods/'+method,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({Mikro:{...loginPayload(settings,secrets),...(method==='SqlVeriOkuV2'?{}:extra)},...(method==='SqlVeriOkuV2'?extra:{})}),redirect:'error',signal:AbortSignal.timeout(20000)});
  const body=await response.json();const envelopeOk=Array.isArray(body.result)&&body.result.length>0&&body.result.every(row=>row&&row.IsError===false&&Number(row.StatusCode)===200);if(!response.ok||!envelopeOk)throw Error(method+': '+JSON.stringify(scrub(body)).slice(0,1800));return scrub(body);
 }
 async function read(sql){const body=await call('SqlVeriOkuV2',{SQLSorgu:sql});const rows=[];for(const result of body.result??[]){const data=Array.isArray(result.Data)?result.Data:[result.Data];for(const item of data)if(item&&typeof item==='object')for(const [key,value]of Object.entries(item))if(/^SQLResult\d+$/.test(key)&&Array.isArray(value))rows.push(...value)}return rows}
 return {settings,call,read};
}


