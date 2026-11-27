import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderTracking} from '../apps/api/dist/order-tracking.js';
test('same document in another branch or document kind never leaks into tracking',()=>{const s={orders:[{id:'x',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:1,kind:0},{id:'y',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:3}],rows:[],supplies:[]};assert.equal(orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0}).lines.length,0)});
test('reused series and sequence from an older year remain separate',()=>{
 const s={orders:[{id:'old',date:'2025-01-01',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:0},{id:'now',date:'2026-01-01',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:0}],rows:[],supplies:[]};
 assert.deepEqual(orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0,year:2025}).lines.map(l=>l.id),['old']);
});
test('finished-only scope excludes non-mamul lines but retains related semi stock and jobs',()=>{
 const base={series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:0,remaining:1};
 const s={orders:[{...base,id:'finished',code:'F',stockKind:4},{...base,id:'semi',code:'S',stockKind:3},{...base,id:'trade',code:'T',stockKind:0}],items:[{code:'F',stage:'finished',bom:[{code:'S'}]},{code:'S',stage:'semi',stock:9,unit:'ADET',bom:[]}],rows:[],supplies:[{id:'JOB',code:'S',quantity:5,departures:[]}]};
 const result=orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0,finishedOnly:true});
 assert.deepEqual(result.lines.map(l=>l.code),['F']);assert.equal(result.lines[0].semiStock,9);assert.equal(result.lines[0].semiProduction,5);
});
test('actual stock is independent of allocated quantity and preserves negative balances',()=>{
 const base={id:'x',code:'F',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:0,remaining:30};
 const s={orders:[base],items:[{code:'F',stage:'finished',unit:'ADET',stock:100,bom:[]}],rows:[{code:'F',allocations:[{orderId:'x',parent:undefined,stock:30}]}],supplies:[]};
 let l=orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0}).lines[0];assert.equal(l.stock,30);assert.equal(l.currentStock,100);
 s.items[0].physicalStock=-2;l=orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0}).lines[0];assert.equal(l.currentStock,-2);
 s.items[0].unit='KG';assert.equal(orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0}).lines[0].currentStock,null);
});
