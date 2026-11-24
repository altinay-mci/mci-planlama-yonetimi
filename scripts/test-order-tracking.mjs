import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderTracking as buildTracking} from '../apps/api/dist/order-tracking.js';
const orderTracking=(s,series,n,c)=>buildTracking(s,series,n,c,{firm:0,branch:0,kind:0});
const order=(id,sequence,customerCode='C')=>({id,series:'B2B',sequence,line:0,customerCode,firm:0,branch:0,kind:0,code:'P',number:`B2B ${sequence}/0`,quantity:10,remaining:10,delivered:0,due:'2026-12-01'});
function fixture(){const orders=[order('a',1),order('b',2)];return {readAt:'2026-11-24',orders,rows:[{code:'P',name:'Product',allocations:orders.map(o=>({orderId:o.id,parent:o.number,stock:2})),issues:[]}],supplies:[{id:'JOB',code:'P',quantity:10,due:'2026-12-02',orderLinks:[{orderId:'a',quantity:8},{orderId:'b',quantity:8}],departures:[]}],materialCommitments:[]};}
test('a shared job capacity is never allocated twice; filtering preserves allocation',()=>{const s=fixture();const a=orderTracking(s,'B2B',1,'C').lines[0],b=orderTracking(s,'B2B',2,'C').lines[0];assert.equal(a.production,8);assert.equal(b.production,2);assert.equal(b.uncovered,6);assert.equal(a.stock,2);assert.equal(a.production+b.production,10)});
test('same product is not evidence that the work order belongs to the customer order',()=>{const s=fixture();s.supplies[0].orderLinks=[];s.supplies[0].orderIds=['a'];const l=orderTracking(s,'B2B',1,'C').lines[0];assert.equal(l.production,0);assert.equal(l.jobs[0].linked,false);assert.equal(l.uncovered,8)});
test('document and customer scope must match exactly',()=>{const s=fixture();assert.equal(orderTracking(s,'OTHER',1,'C').lines.length,0);assert.equal(orderTracking(s,'B2B',1,'OTHER').lines.length,0);assert.equal(orderTracking(s,'B2B',11,'C').lines.length,0)});

test('product production is visible without an order link and excludes outsourced and lower-stage quantities',()=>{
 const s=fixture();s.supplies[0].orderLinks=[];
 s.rows.push({code:'SEMI',stage:'semi',grossAllocations:[{orderId:'a'}]});
 s.supplies.push({id:'LOWER',code:'SEMI',quantity:100,orderLinks:[]},{id:'OUT',code:'P',quantity:50,orderLinks:[],departures:[{id:'D',quantity:50}]});
 const result=orderTracking(s,'B2B',1,'C'),line=result.lines[0];
 assert.equal(line.productProduction,10);assert.equal(result.summary.production,1);
 assert.equal(line.production,0);assert.equal(line.uncovered,8);assert.equal(result.summary.outsourced,1);
});
test('outsourced and production plans do not double count',()=>{const s=fixture();s.supplies[0].departures=[{quantity:5,date:'2026-11-24',unit:'ADET',days:0}];const l=orderTracking(s,'B2B',1,'C').lines[0];assert.equal(l.outsourced,8);assert.equal(l.production,0);assert.equal(l.stock+l.production+l.outsourced+l.uncovered,10)});
test('missing unit conversion is unknown rather than zero stock',()=>{const s=fixture();s.orders[0].issue='Birim dönüşümü gerekli';const l=orderTracking(s,'B2B',1,'C').lines[0];assert.equal(l.stock,null);assert.equal(l.uncovered,null)});

test('semi stock uses distinct recipe items, not blank stock, job quantities or customer allocations',()=>{
 const s=fixture();s.items=[{code:'P',stage:'finished',bom:[{code:'S'},{code:'S'}]},
 {code:'S',stage:'semi',unit:'ADET',stock:33,bom:[{code:'B'}]},
 {code:'B',stage:'blank',unit:'ADET',stock:500,bom:[]}];
 assert.equal(orderTracking(s,'B2B',1,'C').lines[0].semiStock,33);
 assert.equal(orderTracking(s,'B2B',2,'C').lines[0].semiStock,33);
 s.items[1].stock=0;assert.equal(orderTracking(s,'B2B',1,'C').lines[0].semiStock,0);
 s.items[1].unit='KG';assert.equal(orderTracking(s,'B2B',1,'C').lines[0].semiStock,null);
});

test('recipe-linked semi production is shown without order allocation, even with sufficient finished stock; blank jobs stay hidden',()=>{
 const s=fixture();s.rows[0].allocations[0].stock=10;
 s.items=[{code:'P',stage:'finished',bom:[{code:'SEMI'},{code:'SEMI'}]},
  {code:'SEMI',stage:'semi',bom:[{code:'BLANK'}]},
  {code:'BLANK',stage:'blank',bom:[{code:'RAW'}]},
  {code:'RAW',stage:'raw',bom:[]}];
 s.supplies.push({id:'SEMI-JOB',code:'SEMI',quantity:30,orderLinks:[]},
  {id:'BLANK-JOB',code:'BLANK',quantity:200,orderLinks:[]},
  {id:'RAW-JOB',code:'RAW',quantity:500,orderLinks:[]},
  {id:'SEMI-OUT',code:'SEMI',quantity:20,orderLinks:[],departures:[{id:'D1',quantity:20}]});
 const result=orderTracking(s,'B2B',1,'C'),l=result.lines[0];
 assert.equal(l.semiProduction,30);assert.equal(result.summary.production,1);
 assert.equal(l.stock,10);assert.equal(l.uncovered,0);
 assert.deepEqual(l.jobs.map(j=>j.job).sort(),['JOB','SEMI-JOB','SEMI-OUT']);
 assert.equal(l.departureCount,1);
 assert.equal(orderTracking(s,'B2B',2,'C').lines[0].semiProduction,30);
});

test('unlinked product departures are visible without covering the customer order',()=>{
 const s=fixture();s.supplies[0].orderLinks=[];s.supplies[0].departures=[{id:'D1',quantity:20},{id:'D2',quantity:50}];
 const result=orderTracking(s,'B2B',1,'C'),line=result.lines[0];
 assert.equal(line.departureCount,2);assert.equal(result.summary.outsourced,1);
 assert.equal(line.outsourced,0);assert.equal(line.uncovered,8);
 s.rows[0].allocations[0].stock=10;
 assert.equal(orderTracking(s,'B2B',1,'C').lines[0].departureCount,2);
 s.supplies.push({...s.supplies[0],id:'OTHER-OUTPUT'});
 assert.equal(orderTracking(s,'B2B',1,'C').lines[0].departureCount,2);
});
test('lower-stage work orders are visible but not counted as finished supply',()=>{const s=fixture();s.rows.push({code:'SEMI',stage:'semi',grossAllocations:[{orderId:'a'}]});s.supplies.push({id:'SEMI-JOB',code:'SEMI',quantity:50,orderLinks:[]});const l=orderTracking(s,'B2B',1,'C').lines[0];assert.equal(l.jobs.length,2);assert.equal(l.production,8);assert.equal(l.jobs.find(j=>j.code==='SEMI').stage,'semi');assert.equal(orderTracking(s,'B2B',2,'C').lines[0].jobs.length,1)});
