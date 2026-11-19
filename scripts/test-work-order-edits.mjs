import assert from 'node:assert/strict';
import {WorkOrderEditsService} from '../apps/api/dist/work-order-edits.service.js';
const id='00000000-0000-4000-8000-000000000001';
function fixture(){
 let tickets=[],mode='ok',calls=[],consumed=0,row={OpT_Guid:'{'+id+'}',OpT_TamamlananMiktar:10,Opt_TamamlananMiktar2:10,Opt_TamamlananMiktar3:10,Opt_TamamlananMiktar4:10,Opt_BozukMiktar:2,Opt_BozukMiktar2:2,Opt_BozukMiktar3:2,Opt_BozukMiktar4:2,OpT_firmano:0,OpT_subeno:0,OpT_EvrakNoSeri:'TEST',OpT_EvrakNoSira:1,OpT_EvrakSatirNo:0};
 const c={revision:1,read:async sql=>sql.includes('COUNT(*) count')?[{count:consumed}]:sql.includes('FROM dbo.ISEMIRLERI')?[{is_EmriDurumu:1,is_kilitli:false}]:sql.includes('FROM dbo.STOKLAR')?[{sto_kod:'OLD',sto_cins:11,sto_birim1_ad:'KG'},{sto_kod:'NEW',sto_cins:11,sto_birim1_ad:'KG'}]:sql.includes('upl_uretim_tuket=1')?[{upl_kodu:'BL'}]:sql.includes('upl_Guid<>')?[]:[structuredClone(row)],call:async(method,payload)=>{calls.push({method,payload});if(mode==='reject')throw Error('Mikro işlemi reddetti: Test reddi');if(mode==='network')throw Error('Mikro yanıtı alınamadı.');if(mode==='nochange')return {};const patch=method==='KayitKaydetV2'?payload.Kayit[0]:payload.evraklar[0].satirlar[0];row={...row,...patch};return {}}};
 const mikro={status:async role=>{if(role!=='planlama')throw Error('Forbidden')},transferSession:async(role,revision,fn)=>{await mikro.status(role);return fn(c)}};
 const service=new WorkOrderEditsService(mikro,{hasTicket:async()=>false});service.tickets=async()=>tickets;service.save=async value=>{tickets=value};
 const realSource=service.source.bind(service);service.source=async(c,input)=>input.kind==='receipt'?{row:structuredClone(row),jobs:[{is_EmriDurumu:1}],voucher:[structuredClone(row)]}:realSource(c,input);
 return {service,calls,setMode:v=>mode=v,setRow:v=>row=v,change:()=>row.OpT_TamamlananMiktar++,setConsumed:v=>consumed=v,tickets:()=>tickets};
}
{
 const f=fixture();f.setRow({upl_Guid:id,upl_uretim_tuket:0,upl_kodu:'OLD',upl_miktar:20,upl_sarfmiktari:20,upl_rezerveden_teslim_edilen:0,upl_rezervasyon_miktari:0});const material={kind:'material',id,job:'J',code:'NEW',quantity:25,reason:'Yeni hammadde seçimi'};
 f.setConsumed(1);await assert.rejects(f.service.preview(material,'planlama'),/tüketim başlamış/);assert.equal(f.calls.length,0);f.setConsumed(0);const p=await f.service.preview(material,'planlama');await f.service.confirm(p.token,'planlama');assert.deepEqual(f.calls[0].payload,{Tablo:[{No:'59',KayitTipi:'1'}],Kayit:[{upl_Guid:id,upl_kodu:'NEW',upl_miktar:25,upl_sarfmiktari:25}]});
}
console.log('PASS: consumed-material guard and minimal job-only material payload; mocked, no ERP writes.');

for(const kind of [3,4]){
 const f=fixture();f.setRow({upl_Guid:id,upl_uretim_tuket:0,upl_kodu:'OLD',upl_miktar:75,upl_sarfmiktari:75,upl_rezerveden_teslim_edilen:0,upl_rezervasyon_miktari:0});
 const actual=f.service.source.bind(f.service);f.service.source=async(c,input)=>actual({...c,read:async q=>q.includes('FROM dbo.STOKLAR')?[{sto_kod:'OLD',sto_cins:kind,sto_birim1_ad:'ADET'},{sto_kod:'NEW',sto_cins:kind,sto_birim1_ad:'ADET'}]:c.read(q)},input);
 const input={kind:'material',id,job:'J',code:'NEW',quantity:75,reason:'Tüketilen ürünü değiştir'};
 const p=await f.service.preview(input,'planlama');await f.service.confirm(p.token,'planlama');assert.equal(f.calls[0].payload.Kayit[0].upl_kodu,'NEW');assert.equal(f.calls.length,1);
}
console.log('PASS: semi-finished and finished consumption rows can be replaced; main recipe is not written.');

{const calls=[];const sql={preview:async(...args)=>{calls.push(['preview',...args]);return {token:'SQL'}},hasTicket:async()=>true,confirm:async(...args)=>{calls.push(['confirm',...args]);return {message:'SQL confirmed'}}};const service=new WorkOrderEditsService({},sql);const input={kind:'receipt',id,job:'J',completed:12,defective:1,reason:'Adet düzeltme'};assert.equal((await service.preview(input,'planlama')).token,'SQL');await service.confirm('SQL','planlama');assert.equal(calls[0][0],'preview');assert.equal(calls[1][0],'confirm');console.log('PASS: receipt preview and confirmation delegate to SQL, no Mikro mutation API.');}
