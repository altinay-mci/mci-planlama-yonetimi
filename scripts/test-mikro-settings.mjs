import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFile,unlink,mkdir,rmdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroApiService} from '../apps/api/dist/mikro-api.service.js';
import {settingsSchema,passwordHash,mikroDate,loginPayload,assessLogin,connectionReadSucceeded} from '../apps/api/dist/mikro-api.model.js';
const base={revision:0,baseUrl:'192.168.1.184:8094',firmCode:'TEST_ONLY',userCode:'test-user',year:2026,firmNo:0,branchNo:0};
assert.equal(settingsSchema.parse(base).baseUrl,'http://192.168.1.184:8094');
for(const baseUrl of ['https://example.com','http://169.254.169.254','http://192.168.1.184/x','http://user:secret@192.168.1.184','http://192.168.1.184?x=y'])assert.equal(settingsSchema.safeParse({...base,baseUrl}).success,false);
const time=new Date('2026-11-09T22:00:00Z');assert.equal(mikroDate(time),'2026-11-10');assert.equal(passwordHash('fake-password',time),createHash('md5').update('2026-11-10 fake-password').digest('hex'));
assert.equal(loginPayload(base,{password:'fake-password',apiKey:'fake-key'},time).Sifre,passwordHash('fake-password',time));
assert.equal(assessLogin({result:[{StatusCode:400,IsError:true,ErrorMessage:'bad key'}]}),'failure');assert.equal(assessLogin({result:[{StatusCode:200,IsError:false,ErrorMessage:''}]}),'success');assert.equal(assessLogin({something:200}),'unknown');
const response={result:[{StatusCode:200,IsError:false,Data:[{SQLResult1:[{mci_connection_test:1}]}],ErrorMessage:''}]};assert.equal(connectionReadSucceeded(response),true);assert.equal(connectionReadSucceeded({result:[{StatusCode:200,IsError:false}]}),false);
console.log('PASS Yerel adres doğrulama, İstanbul tarihi/MD5, HTTP 200 içindeki Mikro hatası ve sabit SELECT sonucu');
const folder=resolve('.local/mikro-settings-test-'+randomUUID());assert.ok(folder.startsWith(resolve('.local')+'\\'));await mkdir(folder);
const service=new MikroApiService();service.file=resolve(folder,'settings.json');const realFetch=globalThis.fetch;const fakePassword='test-password-'+randomUUID(),fakeKey='test-key-'+randomUUID();
try{
 for(const action of [()=>service.status('arge'),()=>service.save(settingsSchema.parse(base),'arge'),()=>service.test(1,'arge')])await assert.rejects(action,e=>e.getStatus()===403);
 const initial=await service.status('planlama');assert.equal(initial.settings.revision,0);await assert.rejects(()=>service.save(settingsSchema.parse(base),'planlama'),e=>e.getStatus()===400);
 const saved=await service.save(settingsSchema.parse({...base,password:fakePassword,apiKey:fakeKey}),'planlama');assert.equal(saved.settings.revision,1);assert.equal(saved.passwordSet,true);assert.equal(saved.apiKeySet,true);
 const bytes=await readFile(service.file,'utf8');assert.equal(bytes.includes(fakePassword),false);assert.equal(bytes.includes(fakeKey),false);assert.equal(JSON.stringify(saved).includes(fakeKey),false);assert.equal('password'in saved.settings,false);assert.equal('apiKey'in saved.settings,false);
 await assert.rejects(()=>service.save(settingsSchema.parse(base),'planlama'),e=>e.getStatus()===409);
 const second=await service.save(settingsSchema.parse({...base,revision:1}),'planlama');assert.equal(second.settings.revision,2);await assert.rejects(()=>service.test(1,'planlama'),e=>e.getStatus()===409);
 const calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,options});assert.equal(options.redirect,'error');if(options.method==='POST'){const b=JSON.parse(options.body);assert.equal(b.SQLSorgu,'SELECT 1 AS mci_connection_test');assert.equal(b.Mikro.ApiKey,fakeKey);assert.equal(b.Mikro.Sifre,passwordHash(fakePassword));return new Response(JSON.stringify(response),{status:200})}return new Response('{"result":["200"]}',{status:200})};
 const tested=await service.test(2,'planlama');assert.equal(tested.ok,true);assert.equal(calls.length,2);assert.ok(calls[0].url.endsWith('/HealthCheck'));assert.ok(calls[1].url.endsWith('/SqlVeriOkuV2'));assert.equal(JSON.stringify(tested).includes(fakeKey),false);assert.equal(JSON.stringify(await service.status('planlama')).includes(fakePassword),false);
 globalThis.fetch=async()=>new Response(JSON.stringify({result:[{StatusCode:401,IsError:true,ErrorMessage:'echo '+fakeKey+' '+fakePassword}]}),{status:200});const failed=await service.test(2,'planlama');assert.equal(failed.ok,false);assert.equal(JSON.stringify(failed).includes(fakeKey),false);assert.equal(JSON.stringify(failed).includes(fakePassword),false);
 console.log('PASS Windows DPAPI saklama/okuma, boş şifreyi koruma, rol, sürüm, SELECT-only test ve yanıtlarda gizli bilgi maskeleme');
}finally{globalThis.fetch=realFetch;for(const name of ['settings.json','settings.json.tmp'])try{await unlink(resolve(folder,name))}catch(e){if(e.code!=='ENOENT')throw e}await rmdir(folder)}
