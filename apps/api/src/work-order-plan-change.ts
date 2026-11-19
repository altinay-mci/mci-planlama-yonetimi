import {BadRequestException} from '@nestjs/common';
export type JobOperationEdit={id?:string;code:string;center:string;setupSeconds:number;runSeconds:number};
export type JobPlanEdit={job:string;quantity:number;operations:JobOperationEdit[];reason:string;timingReviewed?:boolean};
const id=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toLowerCase();
const same=(a:number,b:number)=>Math.abs(a-b)<1e-6;
const fail=(m:string):never=>{throw new BadRequestException(m)};
export function operationFrozen(source:any,row:any){
 try{requirePendingOperation(row)}catch{return true}
 return (source.receipts??[]).some((r:any)=>id(r.OpT_RotaPlan_uid)===id(row.RtP_Guid)||(Number(r.OpT_OperasyonSafhaNo)===Number(row.RtP_OperasyonSafhaNo)&&r.OpT_OperasyonKodu===row.RtP_OperasyonKodu));
}
export function issuedMaterial(source:any,code:string){return Math.max(0,(source.movements??[]).filter((r:any)=>r.sth_stok_kod===code).reduce((n:number,r:any)=>n+(Number(r.sth_tip)===1?1:Number(r.sth_tip)===0?-1:0)*Number(r.sth_miktar),0))}
export function planQuantityBounds(source:any){
 const out=source.materials.find((m:any)=>Number(m.upl_uretim_tuket)===1),old=Number(out?.upl_miktar);let minimum=1;
 for(const code of new Set<string>(source.materials.filter((m:any)=>Number(m.upl_uretim_tuket)===0).map((m:any)=>m.upl_kodu))){const rows=source.materials.filter((m:any)=>Number(m.upl_uretim_tuket)===0&&m.upl_kodu===code),perUnit=rows.reduce((n:number,m:any)=>n+Number(m.upl_miktar),0)/old;const used=Math.max(issuedMaterial(source,code),rows.reduce((n:number,m:any)=>n+Math.max(Number(m.upl_rezervasyon_miktari)||0,Number(m.upl_rezerveden_teslim_edilen)||0),0));if(perUnit>0)minimum=Math.max(minimum,Math.ceil(used/perUnit-1e-7));}
 const produced=(source.movements??[]).filter((r:any)=>r.sth_stok_kod===out?.upl_kodu).reduce((n:number,r:any)=>n+(Number(r.sth_tip)===0?1:Number(r.sth_tip)===1?-1:0)*Number(r.sth_miktar),0);minimum=Math.max(minimum,Math.ceil(produced-1e-7));
 if(!source.request){const allocations=(source.matches??[]).filter((m:any)=>id(m.se_Temin_uid)===id(out?.upl_Guid)).reduce((n:number,m:any)=>n+Number(m.se_eslesen_miktar),0);minimum=Math.max(minimum,Math.ceil(allocations-1e-7));}
 const quantityLocked=source.routes.some((r:any)=>operationFrozen(source,r));
 return {minimumQuantity:minimum,quantityLocked,quantityLockReason:quantityLocked?'Üretim başlamış operasyonlar bulunduğu için toplam adet bu ekranda korunur. Bekleyen operasyonları düzenleyebilirsiniz.':''};
}
export function materialStatusPlanUpdates(source:any,plan:any){
 if(plan.quantity===plan.oldQuantity)return [];
 const result:any[]=[],deltas=new Map<string,{input:number;output:number}>();
 for(const m of plan.materials){const original=source.materials.find((r:any)=>r.upl_Guid===m.id),d=deltas.get(m.code)??{input:0,output:0};d[Number(original.upl_uretim_tuket)===1?'output':'input']+=m.quantity-m.before;deltas.set(m.code,d);}
 for(const [code,d] of deltas)for(const [kind,field] of [['input','ish_plan_sevkmiktar'],['output','ish_planuretim']] as const){if(Math.abs(d[kind])<1e-9)continue;const rows=(source.materialStatus??[]).filter((r:any)=>!r.ish_iptal&&Number(r.ish_stok_hizm_gider)===0&&r.ish_stokhizm_gid_kod===code);if(!rows.length)continue;const nonzero=rows.filter((r:any)=>Number(r[field])!==0),target=nonzero.length===1?nonzero[0]:rows.length===1?rows[0]:null;if(!target||target.ish_kilitli)fail(code+': Malzeme durumunun plan dağılımı tekil değil veya kilitli; adet değiştirilemez.');const entry=result.find(r=>r.row.ish_Guid===target.ish_Guid);if(entry)entry.values[field]=Number(target[field])+d[kind];else result.push({row:target,values:{[field]:Number(target[field])+d[kind]}});}
 return result;
}
export function requirePendingOperation(row:any){
 if(!row||row.RtP_kilitli||row.Rtp_Kilitli_fl||row.RtP_Basladi_fl||row.RtP_Setup_Bitti_fl||row.RtP_Bitti_fl||row.RtP_Kapandi_fl||['RtP_TamamlananMiktar','RtP_TamamlananSure','RtP_TamamlananSetupSuresi','RtP_BozukMiktar'].some(k=>Number(row[k])!==0))fail('Başlamış, tamamlanmış veya kilitli operasyonun iş merkezi değiştirilemez.');
}
export function jobOperationTiming(row:any,routes:any[],quantity:number){
 const matches=routes.filter(r=>r.URt_OpKod===row.RtP_OperasyonKodu&&Number(r.URt_ID)===Number(row.RtP_OperasyonSafhaNo)&&Number(r.URt_RotaIsMerkeziveSureTespitTipi)===1&&Number(r.URt_UretimMiktari)===1);
 const r=matches.length===1?matches[0]:null;
 if(r&&Number(row.RtP_PlanlananSetupSuresi)===0&&same(Number(row.RtP_PlanlananSure),Number(r.URt_SabitHazirlikSuresi)+Number(r.URt_DegiskenOperasyonSuresi)*quantity))return {setupSeconds:Number(r.URt_SabitHazirlikSuresi),runSeconds:Number(r.URt_DegiskenOperasyonSuresi),known:true};
 return {setupSeconds:Number(row.RtP_PlanlananSetupSuresi),runSeconds:Number(row.RtP_PlanlananSure)/quantity,known:Number(row.RtP_PlanlananSetupSuresi)>0};
}
export function planJobChanges(source:any,input:JobPlanEdit){
 const outputs=source.materials.filter((m:any)=>Number(m.upl_uretim_tuket)===1),out=outputs[0];
 if(outputs.length!==1||!out||!Number.isInteger(Number(out.upl_miktar))||Number(out.upl_miktar)<=0)fail('Tek çıktılı ve adet birimli iş emri seçin.');
 const old=Number(out.upl_miktar),quantity=input.quantity,ratio=quantity/old;
 const bounds=planQuantityBounds(source);
 if(quantity!==old&&bounds.quantityLocked)fail(bounds.quantityLockReason);
 if(quantity!==old&&quantity<bounds.minimumQuantity)fail('Depodan çıkan, rezerve edilen veya siparişe ayrılan miktar nedeniyle iş emri adedi en az '+bounds.minimumQuantity+' olmalı.');
 if(!Number.isInteger(quantity)||quantity<=0||quantity>1e8||!input.operations.length||input.operations.length>100)fail('Miktar ve operasyon sayısını kontrol edin.');
 if(source.routes.some((r:any)=>Number(r.RtP_PlanlananMiktar)!==old))fail('Operasyonların planlanan miktarları farklı; Mikro üzerinden kontrol edin.');
 if(source.materials.some((m:any)=>Number(m.upl_PlanlamaTipi)!==0||Number(m.upl_hesap_tipi)!==0||Number(m.upl_sarfturu)!==0))fail('Özel planlama/sarf hesabı içeren iş emri burada değiştirilemez.');
 if(quantity!==old&&(source.matches??[]).some((e:any)=>source.materials.some((m:any)=>Number(m.upl_uretim_tuket)===0&&(id(e.se_Talep_uid)===id(m.upl_Guid)||id(e.se_Temin_uid)===id(m.upl_Guid)))))fail('Tüketim planı başka belgelere bağlı. Adet değişmeden operasyonları düzenleyebilirsiniz.');
 if(quantity!==old&&source.request&&(source.requestShared||Number(source.request.utl_miktari)!==old||Number(source.request.utl_planlanan_miktar)!==old||source.matches.length!==1||id(source.matches[0].se_Talep_uid)!==id(source.request.utl_Guid)||Number(source.matches[0].se_eslesen_miktar)!==old))fail('Talep başka iş emirleriyle paylaşılıyor. Miktarı Mikro üzerinden düzenleyin.');
 const seen=new Set<string>();
 const compactPhases=!(source.movements??[]).length&&!(source.operationHistory??source.receipts??[]).length&&!source.routes.some((r:any)=>operationFrozen(source,r));
 let newPhase=Math.max(0,...(source.allRoutes??source.routes).map((r:any)=>Number(r.RtP_OperasyonSafhaNo)));
 const operations=input.operations.map((o,n)=>{
  const existing=o.id?source.routes.find((r:any)=>id(r.RtP_Guid)===id(o.id)):null;
  if(o.id&&(!existing||seen.has(id(o.id))))fail('Operasyon satırı bulunamadı veya iki kez seçildi.');if(o.id)seen.add(id(o.id));
  if(existing&&existing.RtP_OperasyonKodu!==o.code)fail('Mevcut operasyonun yerine yeni operasyon için satırı kaldırıp yenisini ekleyin.');
  const frozen=existing?operationFrozen(source,existing):false;
  if(frozen){const t=jobOperationTiming(existing,source.productRoutes,old);if(o.center!==existing.RtP_PlanlananIsMerkezi||!same(o.setupSeconds,t.setupSeconds)||!same(o.runSeconds,t.runSeconds))fail('İşlem görmüş operasyonun merkezi ve süreleri korunmalı.');}
  if(!frozen&&!source.operationCards.some((c:any)=>c.Op_Kodu===o.code))fail('Operasyon tanımı bulunamadı: '+o.code);
  if(!frozen&&o.center&&!source.centers.some((c:any)=>c.IsM_Kodu===o.center))fail('İş merkezi bulunamadı: '+o.center);
  if(!Number.isFinite(o.setupSeconds)||!Number.isFinite(o.runSeconds)||o.setupSeconds<0||o.runSeconds<0||o.setupSeconds+o.runSeconds*quantity>2147483647)fail('Operasyon süreleri geçersiz veya sınırı aşıyor.');
  if(existing&&old!==quantity&&!jobOperationTiming(existing,source.productRoutes,old).known&&!input.timingReviewed)fail('Eski planda hazırlık/işlem süreleri ayrıştırılamadı. Süre alanlarını kontrol edip onaylayın.');
  const phase=compactPhases?n+1:existing?Number(existing.RtP_OperasyonSafhaNo):++newPhase,line=n;
  if(!Number.isSafeInteger(phase)||phase<1||phase>32767||!Number.isSafeInteger(line)||line<0||line>2147483647)fail('Operasyon aşama veya satır numarası geçersiz.');
  return {...o,id:existing?.RtP_Guid,phase,next:0,line,frozen,totalSeconds:o.setupSeconds+o.runSeconds*quantity};
 });
 for(let n=0;n<operations.length;n++)operations[n].next=operations[n+1]?.phase??0;
 if(source.routes.some((r:any)=>operationFrozen(source,r)&&!seen.has(id(r.RtP_Guid))))fail('Başlamış veya tamamlanmış operasyon kaldırılamaz.');
 const ordered=[...source.routes].sort((a:any,b:any)=>Number(a.RtP_SatirNo)-Number(b.RtP_SatirNo));
 const materials=source.materials.map((m:any)=>{
  const output=Number(m.upl_uretim_tuket)===1,oldPhase=Number(m.upl_safhano);
  let phase=oldPhase;
  if(output&&oldPhase>0)phase=operations[operations.length-1].phase;
  if(!output&&oldPhase>0){const beforeIndex=ordered.findIndex((r:any)=>Number(r.RtP_OperasyonSafhaNo)===oldPhase);if(beforeIndex<0)fail('Malzeme aşaması mevcut operasyonlarla eşleşmiyor.');const candidates=[...ordered.slice(beforeIndex),...ordered.slice(0,beforeIndex).reverse()];const next=candidates.map((r:any)=>operations.find(o=>id(o.id)===id(r.RtP_Guid))).find(Boolean);phase=next?.phase??operations[0].phase;}
  const amount=output?quantity:Number(m.upl_miktar)*ratio,sarf=output?Number(m.upl_sarfmiktari):Number(m.upl_sarfmiktari)*ratio;
  if(m.upl_kilitli&&(!same(amount,Number(m.upl_miktar))||phase!==oldPhase))fail('Kilitli malzeme satırının miktarı veya aşaması değiştirilemez.');
  if(!Number.isFinite(amount)||amount<=0||!Number.isFinite(sarf))fail('Malzeme miktarı hesaplanamadı.');
  return {id:m.upl_Guid,code:m.upl_kodu,before:Number(m.upl_miktar),quantity:amount,sarf,productionQuantity:output?Number(m.upl_uret_miktar):Number(m.upl_uret_miktar)*ratio,phase};
 });
 return {oldQuantity:old,quantity,code:out.upl_kodu,materials,operations,removed:source.routes.filter((r:any)=>!seen.has(id(r.RtP_Guid))).map((r:any)=>r.RtP_Guid)};
}
