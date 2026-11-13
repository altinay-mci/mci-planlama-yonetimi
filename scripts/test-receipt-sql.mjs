import assert from 'node:assert/strict';
import {ReceiptSqlService} from '../apps/api/dist/receipt-sql.service.js';
const service=new ReceiptSqlService({status:async()=>({settings:{firmCode:'WRONG'}})});
const input={kind:'receipt',id:'6DF4E998-ED69-4ED0-89ED-9B0279E0286C',job:'JOB',completed:12,defective:2,reason:'Operatör düzeltme'};
const row={OpT_Guid:input.id,OpT_IsEmriKodu:'JOB',OpT_RotaPlan_uid:'R',OpT_UrunKodu:'P',OpT_OperasyonKodu:'FG',OpT_OperasyonSafhaNo:1,OpT_TamamlananMiktar:10,Opt_BozukMiktar:1,Opt_TamamlananMiktar2:10,Opt_TamamlananMiktar3:10,Opt_TamamlananMiktar4:0,Opt_BozukMiktar2:1,Opt_BozukMiktar3:1,Opt_BozukMiktar4:0};
const route={RtP_IsEmriKodu:'JOB',RtP_UrunKodu:'P',RtP_OperasyonKodu:'FG',RtP_OperasyonSafhaNo:1,RtP_TamamlananMiktar:10,RtP_BozukMiktar:1};
assert.equal(service.patch(row,input).Opt_TamamlananMiktar2,12);assert.equal(service.patch(row,input).Opt_TamamlananMiktar4,0);
assert.equal(service.patch(row,input).Opt_BozukMiktar3,2);
assert.equal(service.patch({...row,Opt_BozukMiktar:0,Opt_BozukMiktar2:0,Opt_BozukMiktar3:0},input).Opt_BozukMiktar2,2);
assert.throws(()=>service.patch({...row,Opt_TamamlananMiktar4:2000},input),/katsayısı/);
for(const patch of [{completed:-1},{defective:0.5},{reason:''},{id:'invalid'}])assert.throws(()=>service.validate({...input,...patch}));
await assert.rejects(service.pool('arge'),/yalnız Planlama/);await assert.rejects(service.pool('planlama'),/yalnız Planlama/);
function fixture({job={},receipt={},plan={},unit='ADET'}={}){const s=new ReceiptSqlService({});s.query=async(db,q)=>q.includes('FROM dbo.ISEMIRLERI')?[{is_EmriDurumu:1,...job}]:q.includes('FROM dbo.URETIM_ROTA_PLANLARI')?[{...route,...plan}]:q.includes('FROM dbo.STOKLAR')?[{unit}]:[{...row,...receipt}];return s;}
await fixture().source({},input);
for(const config of [{job:{is_EmriDurumu:2}},{receipt:{OpT_kilitli:true}},{plan:{RtP_TamamlananMiktar:999}},{plan:{RtP_UrunKodu:'OTHER'}},{plan:{RtP_OperasyonSafhaNo:2}},{plan:{Rtp_Kilitli_fl:true}},{unit:'KG'}])await assert.rejects(fixture(config).source({},input));
console.log('PASS: test-only role/firm guards, positive integer inputs, secondary units, route linkage, locked/closed jobs and receipts, aggregate consistency. Mocked; no ERP writes.');
