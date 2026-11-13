import {performance} from 'node:perf_hooks';
import {linkedCodes,orderPlanCodes} from '../apps/web/src/order-status.ts';
import {calculateRequirements} from '../packages/core/src/requirements.ts';
const start=performance.now();const r=await fetch('http://127.0.0.1:3100/api/planning',{headers:{'x-pilot-role':'planlama'}});const d=await r.json();console.log(JSON.stringify({apiMs:Math.round(performance.now()-start),items:d.items?.length,orders:d.orders?.length,rows:d.rows?.length,bytes:JSON.stringify(d).length}));if(!d.loaded)process.exit(0);
let t=performance.now();for(const o of d.orders){const linked=linkedCodes(d.items,o.code);d.items.filter(i=>linked.has(i.code)).flatMap(i=>[i.code,i.name]);for(let stage=0;stage<3;stage++){const codes=orderPlanCodes(d.rows,d.items,o);d.items.filter(i=>codes.has(i.code));}}console.log('renderLookupMs='+Math.round(performance.now()-t));
t=performance.now();calculateRequirements({items:d.items,orders:d.orders,supplies:d.supplies,quantities:{'180768123080512':700}});console.log('calculationMs='+Math.round(performance.now()-t));
