import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderTracking} from '../apps/api/dist/order-tracking.js';
test('same document in another branch or document kind never leaks into tracking',()=>{const s={orders:[{id:'x',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:1,kind:0},{id:'y',series:'B2B',sequence:1,customerCode:'C',firm:0,branch:0,kind:3}],rows:[],supplies:[]};assert.equal(orderTracking(s,'B2B',1,'C',{firm:0,branch:0,kind:0}).lines.length,0)});
