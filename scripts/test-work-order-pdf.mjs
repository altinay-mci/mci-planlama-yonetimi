import assert from 'node:assert/strict';
import {specialCode,defaultForm,workOrderPdf} from '../apps/api/dist/work-order-pdf.js';
for(const code of ['181758052190104','1111111111','1111111111-ICAR-L-YM','1111111111-BL'])assert.equal(specialCode(code),true);
for(const code of ['180747132180003','7470-32180003','HL-BL-HSS-M03'])assert.equal(specialCode(code),false);
for(const [code,stockKind,kind] of [['HL-BL-PM-M03',3,'blank'],['7480-33180514',3,'semi'],['180747132180003',4,'fason'],['180747032180003',4,'uncoated']])assert.equal(defaultForm({materials:[{code,name:code,stockKind,kind:1}]}),kind);
const base={job:'TEST',firm:'SBACNC_TEST',header:{is_Aciklama:'Ölçü kontrolü'},jobs:[{code:'1111111111-ICAR-L-YM'}],materials:[],operations:[],orders:[]};
const pdf=await workOrderPdf(base,'semi');assert.equal(pdf.subarray(0,4).toString(),'%PDF');
console.log('PASS: special legacy and new private semi/Blank codes, four form defaults, Turkish note PDF generated in memory. No ERP writes.');
