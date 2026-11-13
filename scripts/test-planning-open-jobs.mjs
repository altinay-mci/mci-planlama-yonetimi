import assert from 'node:assert/strict';import {openWorkOrderCounts} from '../apps/api/dist/planning-open-jobs.js';
const r=(job,code,status,output=1,planned=10)=>({upl_isemri:job,upl_kodu:code,status,upl_uretim_tuket:output,planned});
assert.deepEqual(openWorkOrderCounts([r('A','BL',1),r('A','BL',1),r('B','BL',0),r('C','BL',2),r('D','BL',1,0),r('E','S',1),r('Z','F',0,1,0)]),{BL:{total:2,active:1,planned:1},S:{total:1,active:1,planned:0}});assert.deepEqual(openWorkOrderCounts([]),{});console.log('PASS: open counts, active/planned distinction, dedup, closed/consumption/zero exclusion.');
