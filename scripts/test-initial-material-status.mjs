import assert from 'node:assert/strict';
import {initialMaterialStatuses,initialMaterialStatusesMatch} from '../apps/api/dist/initial-material-status.js';
const job='TEST-STATUS';
const material=(code,quantity,direction=0,extra={})=>({upl_isemri:job,upl_kodu:code,upl_miktar:quantity,upl_uretim_tuket:direction,upl_PlanlamaTipi:0,upl_hesap_tipi:0,upl_sarfturu:0,upl_fasoncukod:'',...extra});
const source=[material('PRODUCT',500,1),material('RAW',25,0,{upl_safhano:1,upl_depno:2,ish_uret_miktar:999}),material('raw',50,0,{upl_safhano:2,upl_depno:3}),material('RAW',10,0,{upl_fasoncukod:'OTHER'})],before=JSON.stringify(source);
const rows=initialMaterialStatuses(source,job);assert.equal(JSON.stringify(source),before);assert.equal(rows.length,3);assert.equal(rows[0].ish_planuretim,500);assert.equal(rows[1].ish_plan_sevkmiktar,75);assert.equal(rows[2].ish_plan_sevkmiktar,10);assert.equal(rows[2].ish_fasoncu,'OTHER');
assert.equal(Object.keys(rows[0]).length,57);
for(const row of rows){assert.equal(row.ish_fileid,1013);for(const[key,value]of Object.entries(row))if(/ish_(?:sevk|iade|tuket|uret|uretiade)_(?:miktar|deger\d|deg\d)|ish_(?:GenelUretimMaliyeti|DirektIscilikMaliyeti)_/.test(key))assert.equal(value,0,key);}
assert(initialMaterialStatusesMatch(source,job,rows));assert(!initialMaterialStatusesMatch(source,job,rows.slice(1)));assert(!initialMaterialStatusesMatch(source,job,[...rows,rows[0]]));assert(!initialMaterialStatusesMatch(source,job,rows.map((r,i)=>i===1?{...r,ish_plan_sevkmiktar:74}:r)));assert(!initialMaterialStatusesMatch(source,job,rows.map(r=>({...r,ish_iptal:true}))));
const sameCode=initialMaterialStatuses([material('X',3,1),material('X',2,0)],job);assert.equal(sameCode.length,1);assert.equal(sameCode[0].ish_planuretim,3);assert.equal(sameCode[0].ish_plan_sevkmiktar,2);
for(const patch of [{upl_miktar:0},{upl_miktar:-1},{upl_miktar:Infinity},{upl_uretim_tuket:2},{upl_PlanlamaTipi:1},{upl_hesap_tipi:1},{upl_sarfturu:1},{upl_isemri:'WRONG'},{upl_kodu:''}])assert.throws(()=>initialMaterialStatuses([material('X',1,0,patch)],job));
console.log('PASS: 57-field fresh rows; grouped stock/job/subcontractor keys; repeated phases/depots; production/consumption totals; zero actuals/costs; no source mutation; readback validation and invalid input guards.');
