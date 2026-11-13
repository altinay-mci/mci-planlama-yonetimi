import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {unlink} from 'node:fs/promises';
const base='http://127.0.0.1:3100/api';
const call=async(p,body,role='planlama')=>{const r=await fetch(base+p,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','x-pilot-role':role},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,body:await r.json()}};
assert.equal((await call('/offline/mode',{enabled:true},'arge')).status,403);
assert.equal((await call('/offline/mode',{enabled:true})).body.enabled,true);
const planning=await call('/planning');assert.equal(planning.status,200);assert.equal(planning.body.offline,true);assert(planning.body.items.length>0);console.log('PASS: çevrimdışı planlama kopyası',planning.body.items.length,'ürün;',planning.body.orders.length,'sipariş; veri tarihi',planning.body.readAt);
const blocked=await call('/planning/refresh',{});assert.equal(blocked.status,409);assert.match(blocked.body.message,/Çevrimdışı/);
const context=await call('/planning/requests/context',{code:'TEST',quantities:{}});assert.equal(context.body.offline,true);
const id=randomUUID(),payload={id,kind:'work-order',payload:{code:'OFFLINE-SMOKE-TEST',quantity:1,date:'2026-11-13',due:'2026-11-13',planningNote:'Yerel test; gönderilmez',allowNoNeed:false,quantities:{}}};
try{
 const first=await call('/offline/queue',payload);assert.equal(first.status,201);assert.equal(first.body.status,'pending');assert.equal((await call('/offline/queue',payload)).body.id,id);assert.equal((await call('/offline/prepare',{id})).status,409);assert.equal((await call('/offline/confirm',{id})).status,409);assert((await call('/offline/queue')).body.items.some(r=>r.id===id));assert.equal((await call('/offline/cancel',{id})).body.status,'cancelled');
 console.log('PASS: HTTP yerel taslak, aynı kimlikle tekrar kayıt, çevrimdışı kontrol/gönderim engeli ve iptal. Mikro’ya gönderim yapılmadı.');
}finally{await unlink('.local/offline/outbox/'+id+'.json').catch(()=>{})}
assert.equal((await fetch('http://127.0.0.1:5173/')).status,200);console.log('Frontend 200; çevrimdışı mod açık bırakıldı.');
