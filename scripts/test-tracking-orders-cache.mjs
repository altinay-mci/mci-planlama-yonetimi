import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TrackingOrdersCache,readTrackingOrders} from '../apps/api/dist/tracking-orders.js';
import {PlanningService} from '../apps/api/dist/planning.service.js';

const raw={sip_Guid:'A',sip_evrakno_seri:'B2B',sip_evrakno_sira:18,sip_satirno:0,sip_musteri_kod:'C',sip_stok_kod:'P',sip_tarih:'2026-11-24',sip_teslim_tarih:'2026-12-01',sip_miktar:10,sip_teslim_miktar:2,sip_birim_pntr:1,sip_cins:'0',sip_firmano:0,sip_subeno:0,sto_isim:'Product',sto_kisa_ismi:'123',sto_cins:4,sto_iptal:false};
test('fast reads preserve quantities, scope and unit validation',async()=>{
 const sqls=[];const orders=await readTrackingOrders({read:async sql=>{sqls.push(sql);return sql.includes('COUNT_BIG')?[{n:1}]:[{...raw,sip_birim_pntr:2}];}});
 assert.equal(orders[0].remaining,8);assert.equal(orders[0].kind,0);assert.equal(orders[0].customerCode,'C');assert.ok(orders[0].issue);
 assert.ok(sqls.every(sql=>sql.startsWith('SELECT ')));
 assert.ok(sqls.every(sql=>sql.includes('LEFT JOIN dbo.STOKLAR')));
 await assert.rejects(readTrackingOrders({read:async sql=>sql.includes('COUNT_BIG')?[{n:2}]:[raw]}),/okuma sırasında/);
});
test('concurrent reads share one load, cache hits avoid SQL and revisions invalidate',async()=>{
 const cache=new TrackingOrdersCache();let calls=0;let release;
 const load=()=>{calls++;return new Promise(resolve=>{release=resolve;});};
 const a=cache.get(1,load),b=cache.get(1,load);await Promise.resolve();release([raw]);
 assert.strictEqual(await a,await b);assert.equal(calls,1);
 await cache.get(1,load);assert.equal(calls,1);
 await cache.get(2,async()=>{calls++;return [];});assert.equal(calls,2);
 await assert.rejects(cache.get(3,async()=>{throw Error('offline')}));
 const recovered=await cache.get(3,async()=>[raw]);assert.equal(recovered.orders.length,1);
});
test('new, edited and removed order lines are reflected without waiting for a full refresh',async()=>{
 let source=[raw],fullRefreshes=0,policyRevision=0;
 const service=new PlanningService({status:async()=>({settings:{revision:1}}),transferSession:async(_role,revision,work)=>{
  assert.equal(revision,1);return work({read:async sql=>sql.includes('COUNT_BIG')?[{n:source.length}]:source});
 }});
 service.policy=async()=>({revision:policyRevision,minimums:{},useMikroMinimum:false});
 service.snapshot={trackingVersion:2,settingsRevision:1,readAt:new Date().toISOString(),items:[{code:'P',name:'Product',stage:'finished',stock:5,unit:'ADET',bom:[],issues:[]}],orders:[],supplies:[],sourceMinimum:{},warnings:[]};
 service.refresh=async()=>{fullRefreshes++;throw Error('must not wait for a full refresh')};
 const scope={firm:0,branch:0,kind:0};
 let data=await service.tracking('B2B',18,'C','satis',scope);
 assert.equal(data.lines.length,1);assert.equal(data.lines[0].remaining,8);assert.equal(data.lines[0].stock,5);
 assert.equal(fullRefreshes,0);assert.ok(data.ordersReadAt);
 const first=await service.current('satis'),cached=await service.current('satis');assert.strictEqual(first,cached);
 policyRevision++;assert.notStrictEqual(await service.current('satis'),cached);
 source=[{...raw,sip_miktar:22}];service.trackingOrders=new TrackingOrdersCache();
 data=await service.tracking('B2B',18,'C','satis',scope);assert.equal(data.lines[0].remaining,20);
 source=[];service.trackingOrders=new TrackingOrdersCache();
 data=await service.tracking('B2B',18,'C','satis',scope);assert.equal(data.lines.length,0);
});

test('non-mamul stock cards are excluded from order tracking',async()=>{
 const rows=await readTrackingOrders({read:async sql=>sql.includes('COUNT_BIG')?[{n:2}]:[{...raw,sip_Guid:'trade',sto_cins:0},{...raw,sip_Guid:'service',sto_cins:null}]});
 assert.equal(rows.length,0);
});
