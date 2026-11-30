import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sortedDiameters} from '../src/diameter-order.ts';
const rows=labels=>labels.map(label=>({key:label,label,code:label,order:label}));
test('diameters sort numerically including decimal point/comma without changing source or codes',()=>{
 const source=rows(['M60','M04','M03','M2,5','M3.5','M01','M10']);
 assert.deepEqual(sortedDiameters(source).map(d=>d.label),['M01','M2,5','M03','M3.5','M04','M10','M60']);
 assert.equal(source[0].label,'M60');assert.equal(sortedDiameters(source)[3],source[4]);
});
test('fractional and mixed inch sizes sort by nominal diameter',()=>{
 assert.deepEqual(sortedDiameters(rows(['G1','G3/4','G1/8','G1/2','G1/4'])).map(d=>d.label),['G1/8','G1/4','G1/2','G3/4','G1']);
 assert.deepEqual(sortedDiameters(rows(['1-1/4','3/4','1','1 1/2'])).map(d=>d.label),['3/4','1','1-1/4','1 1/2']);
});
