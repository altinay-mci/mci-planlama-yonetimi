import assert from 'node:assert/strict';
import {semiToFinishedJobs,stockStage} from '../apps/api/dist/planning-outsourcing.js';
const stocks=[{sto_kod:'F',sto_isim:'Mamul',sto_cins:4},{sto_kod:'BF',sto_isim:'Kaplamasız mamul',sto_cins:'4'},{sto_kod:'S',sto_isim:'Yarı mamul',sto_cins:3},{sto_kod:'ST-BL-HSS-M08',sto_isim:'Blank',sto_cins:3},{sto_kod:'R',sto_isim:'Hammadde',sto_cins:0}];
const row=(job,code,output,planned=10)=>({upl_isemri:job,upl_kodu:code,upl_uretim_tuket:output,planned});
const work=[row('COATED','S',0),row('COATED','F',1),row('UNCOATED','S','0'),row('UNCOATED','BF','1'),row('SEMI','ST-BL-HSS-M08',0),row('SEMI','S',1),row('BLANK','R',0),row('BLANK','ST-BL-HSS-M08',1),row('OTHER','F',1),row('DIRECT','ST-BL-HSS-M08',0),row('DIRECT','F',1),row('ZERO','S',0,0),row('ZERO','F',1)];
assert.deepEqual([...semiToFinishedJobs(stocks,work)].sort(),['COATED','UNCOATED']);assert.equal(stockStage(stocks[3]),'blank');assert.equal(stockStage({...stocks[3],sto_kod:'1111111111-BL'}),'blank');assert.equal(stockStage(stocks[2]),'semi');assert.equal(semiToFinishedJobs([],work).size,0);
console.log('PASS: semi consumption + finished output in same job; uncoated included; blank/raw/different jobs/zero consumption excluded; no flag dependency.');
