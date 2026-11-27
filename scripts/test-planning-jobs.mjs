import '../apps/api/node_modules/reflect-metadata/Reflect.js';
import {PlanningJobsService} from '../apps/api/dist/planning-jobs.service.js';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const folder=await mkdtemp(path.join(tmpdir(),'mci-job-tests-'));
try{
 const calls=[];let jobs=[],slips=[],header={is_Guid:'00000000-0000-4000-8000-000000000001',is_Kod:'J1',is_EmriDurumu:1},version=1,fail=false;
 const routes=()=>[{RtP_Guid:'A',RtP_IsEmriKodu:'J1',RtP_UrunKodu:'P',RtP_SonrakiSafhaNo:2,RtP_TamamlananMiktar:100},{RtP_Guid:'B',RtP_IsEmriKodu:'J1',RtP_UrunKodu:'P',RtP_SonrakiSafhaNo:0,RtP_OperasyonKodu:'FINAL',RtP_PlanlananIsMerkezi:'CENTER',RtP_OperasyonSafhaNo:2,RtP_TamamlananMiktar:jobs[0]?.completed??0}];
 const client={revision:1,read:async sql=>{
  if(sql.includes('SELECT is_Kod job'))return jobs.map(j=>({job:j.job}));
  if(sql.includes('SELECT i.is_Kod job'))return structuredClone(jobs);
  if(sql.includes('SELECT * FROM dbo.ISEMIRLERI'))return [structuredClone(header)];
  if(sql.includes('SELECT is_EmriDurumu'))return [{status:header.is_EmriDurumu}];
  if(sql.includes('dbo.URUNLER'))return [{uru_stok_kod:'P',version}];
  if(sql.includes('dbo.URUN_RECETELERI'))return [{rec_anakod:'P'}];
  if(sql.includes('dbo.URUN_ROTALARI'))return [{URt_RotaUrunKodu:'P'}];
  if(sql.includes('dbo.URETIM_ROTA_PLANLARI'))return routes();
  if(sql.includes('dbo.URETIM_OPERASYONLARI'))return [{code:'FINAL',stockEntry:1}];
  if(sql.includes('dbo.URETIM_OPERASYON_HAREKETLERI'))return slips;
  if(sql.includes('dbo.STOKLAR'))return [{unit:'ADET'}];
  throw Error(sql);
 },call:async(method,payload)=>{
  calls.push({method,payload});
  if(method==='UretimIsEmriOlusturV2')jobs=[{job:'J1',code:'P',quantity:payload.satirlar[0].uretilecek_miktar,completed:0,status:1}];
  if(method==='OperasyonTamamlamaFisKaydetV2'){const quantity=payload.evraklar[0].satirlar[0].OpT_TamamlananMiktar;slips=[{quantity}];if(!fail)jobs[0].completed+=quantity;}
  if(method==='KayitKaydetV2'){if(fail)throw Error('Kapatma sonucu doğrulanamadı');header={...header,...payload.Kayit[0]};}
  return {};
 }};
 const mikro={status:async role=>{if(role!=='planlama')throw Error('Forbidden');return {settings:{revision:1}}},transferSession:async(role,rev,fn)=>{await mikro.status(role);return fn(client)}};
 mikro.requireWrites=async(role,...operations)=>{await mikro.status(role);assert.deepEqual(operations,['WorkOrderUpdate']);};
 const planning={refresh:async()=>{},calculate:async()=>({policy:{revision:1},rows:[{code:'P',stage:'finished',issues:[],net:20,minimum:10,suggested:20}],orders:[]})};
 const service=new PlanningJobsService(mikro,planning);service.file=path.join(folder,'tickets.json');
 await assert.rejects(service.preview('P',25,{},'planlama'),/Doğrudan/);assert.equal(calls.length,0);
 jobs=[{job:'J1',code:'P',quantity:25,completed:0,status:1}];
 jobs[0].completed=10;
 const close=await service.closePreview('J1',10,'planlama');assert.equal(close.completion.delta,0);await service.confirm(close.id,'planlama');assert.equal(jobs[0].completed,10);assert.equal(header.is_EmriDurumu,2);assert.equal(calls.filter(c=>c.method==='OperasyonTamamlamaFisKaydetV2').length,0);
 await service.confirm(close.id,'planlama');assert.equal(calls.length,1);
 header.is_EmriDurumu=1;fail=true;
 const failure=await service.closePreview('J1',10,'planlama');await assert.rejects(service.confirm(failure.id,'planlama'),/doğrulanamadı/);assert.equal(header.is_EmriDurumu,1);await assert.rejects(service.confirm(failure.id,'planlama'),/kullanılmış/);
 await assert.rejects(service.preview('P',1,{},'arge'),/Forbidden/);
 console.log('PASS: tamamlanmış üretimde yalnız kapatma, tekil onay, belirsiz sonuçta yeniden göndermeme ve rol/işlem yetkisi. Operasyon ve stok aktarımı test-operation-posting.mjs içinde ayrıca test edilir.');
}finally{await rm(folder,{recursive:true,force:true})}
