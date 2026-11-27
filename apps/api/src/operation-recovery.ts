import {acquireOperationLock} from './operation-lock.js';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ConflictException,BadRequestException} from '@nestjs/common';
import {folder,saveOperation,type Client} from './operation-posting.js';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const q=(s:string)=>"N'"+s.replaceAll("'","''")+"'";
const guid=(s:unknown)=>String(s??'').replace(/[{}]/g,'').toLowerCase();
const fail=(s:string):never=>{throw new ConflictException(s);};
async function load(c:Client,id:string){
 if(!/^[a-f0-9-]{36}$/i.test(id))throw new BadRequestException('Geçersiz bildirim.');
 const t=JSON.parse(await readFile(folder+'/'+id+'.json','utf8'));
 if(t.input.id!==id||t.signature!==hash({input:t.input,revision:c.revision}))fail('Bildirim hedefi veya bağlantı sürümü değişti.');
 return t;
}
async function inspect(c:Client,t:any){
 const input=t.input,job=q(input.job),note='MCi '+input.id,reference='MO'+input.id.replaceAll('-','').slice(0,18);
 const slips=await c.read(`SELECT OpT_Guid,OpT_RotaPlan_uid,OpT_TamamlananMiktar FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=${job} AND Opt_aciklama=${q(note)} AND OpT_iptal=0`);
 const routes=await c.read(`SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=${job} AND RtP_iptal=0 ORDER BY RtP_Guid`);
 const moves=await c.read(`SELECT sth_Guid,sth_stok_kod,sth_tip,sth_cins,sth_miktar,sth_giris_depo_no,sth_cikis_depo_no,sth_belge_no FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=${job} AND sth_iptal=0 ORDER BY sth_Guid`);
 const original=t.routes.find((r:any)=>guid(r.RtP_Guid)===guid(input.routeId));
 if(!original)fail('Başlangıç rota kanıtı eksik.');
 const operationOk=slips.length===1&&guid(slips[0].OpT_Guid)===guid(input.id)&&guid(slips[0].OpT_RotaPlan_uid)===guid(input.routeId)&&Number(slips[0].OpT_TamamlananMiktar)===input.quantity;
 const routesOk=routes.length===t.routes.length&&routes.every((r:any)=>{const old=t.routes.find((b:any)=>guid(b.RtP_Guid)===guid(r.RtP_Guid));return old&&r.RtP_OperasyonKodu===old.RtP_OperasyonKodu&&r.RtP_UrunKodu===old.RtP_UrunKodu&&Number(r.RtP_PlanlananMiktar)===Number(old.RtP_PlanlananMiktar)&&Number(r.RtP_TamamlananMiktar)===Number(old.RtP_TamamlananMiktar)+(guid(r.RtP_Guid)===guid(input.routeId)?input.quantity:0);});
 const oldIds=new Set(t.beforeMoves.map((m:any)=>guid(m.sth_Guid))),added=moves.filter((m:any)=>!oldIds.has(guid(m.sth_Guid)));
 const oldOk=hash(moves.filter((m:any)=>oldIds.has(guid(m.sth_Guid))))===hash(t.beforeMoves);
 const stockOk=added.length===t.expected.length&&t.expected.every((e:any)=>added.filter((m:any)=>m.sth_stok_kod===e.code&&Number(m.sth_tip)===e.type&&Number(m.sth_cins)===7&&Math.abs(Number(m.sth_miktar)-e.quantity)<1e-7&&Number(m[e.type===0?'sth_giris_depo_no':'sth_cikis_depo_no'])===e.depot&&m.sth_belge_no===reference).length===1);
 let action='blocked',message='Kayıtlar tam doğrulanamadı. Yeniden gönderim kapalı; Mikro kayıtları incelenmeli.';
 if(operationOk&&routesOk&&oldOk){
  if(stockOk){action='reconcile';message='Operasyon ve stok kayıtları doğrulandı. Yeniden yazmadan bildirimi tamamlandı olarak işaretleyin.';}
  else if(!added.length&&t.expected.length&&t.state==='sending'&&t.materials){action='complete-stock';message='Operasyon kayıtlı; stok gönderimi henüz başlamamış. Yalnız eksik üretim giriş/tüketim fişi oluşturulacak.';}
  else if(!added.length&&t.state==='stock-sending')message='Stok isteği gönderilmiş olabilir. Sonuç belirsizken yeniden fiş oluşturulamaz. Mikro işleminin sonucu doğrulanmalı.';
 }
 return {action,message,fingerprint:hash({signature:t.signature,state:t.state,slips,routes,moves}),id:input.id,job:input.job,quantity:input.quantity,operation:original.RtP_OperasyonKodu,added,slips};
}
export async function recoveryPreview(c:Client,id:string){const t=await load(c,id);if(t.state==='done')return {id,action:'done',message:'Bildirim tamamlandı.',job:t.input.job};return inspect(c,t);}
export async function recoveryConfirm(c:Client,id:string,fingerprint:string){
 const initial=await load(c,id);const release=await acquireOperationLock(folder,initial.input.job);
 try{
  const t=await load(c,id);if(t.state==='done')return t.result;
  let view=await inspect(c,t);if(view.fingerprint!==fingerprint)fail('Kayıtlar değişti. Yeniden kontrol edin.');if(view.action==='blocked')fail(view.message);
  if(view.action==='complete-stock'){
   const job=q(t.input.job),header=await c.read(`SELECT is_EmriDurumu,is_kilitli FROM dbo.ISEMIRLERI WHERE is_Kod=${job} AND is_iptal=0`);
   if(header.length!==1||Number(header[0].is_EmriDurumu)!==1||header[0].is_kilitli)fail('İş emri aktif ve kilitsiz olmalı.');
   const materials=await c.read(`SELECT upl_kodu,upl_uretim_tuket,upl_miktar,upl_depno FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=${job} AND upl_iptal=0 ORDER BY upl_Guid`);
   if(hash(materials)!==hash(t.materials))fail('Malzeme planı değişti. Kurtarma durduruldu.');
   const flags=await c.read(`SELECT Op_UrunGirisOlustur,Op_UretimeSevkOlustur FROM dbo.URETIM_OPERASYONLARI WHERE Op_Kodu=${q(view.operation)} AND Op_iptal=0`);
   if(flags.length!==1||!flags[0].Op_UrunGirisOlustur||!flags[0].Op_UretimeSevkOlustur)fail('Operasyon stok politikası değişti.');
   for(const m of t.expected){
    const card=await c.read(`SELECT sto_birim1_ad,sto_detay_takip FROM dbo.STOKLAR WHERE sto_kod=${q(m.code)} AND sto_iptal=0`);
    if(card.length!==1||!['ADET','AD','PCS'].includes(String(card[0].sto_birim1_ad).trim().toUpperCase())||Number(card[0].sto_detay_takip)!==0)fail('Ürün birimi veya takip politikası değişti.');
    if(m.depot!==0&&(await c.read(`SELECT dep_no FROM dbo.DEPOLAR WHERE dep_no=${m.depot} AND dep_iptal=0`)).length!==1)fail('Depo tanımı değişti.');
    if(m.type===1){const rows=await c.read(`SELECT COALESCE(SUM(CASE WHEN sth_tip IN(0,2) AND sth_giris_depo_no=${m.depot} THEN sth_miktar ELSE 0 END-CASE WHEN sth_tip IN(1,2) AND sth_cikis_depo_no=${m.depot} THEN sth_miktar ELSE 0 END),0) quantity FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins NOT IN(9,15) AND sth_tarih<=GETDATE() AND sth_stok_kod=${q(m.code)}`);if(Number(rows[0]?.quantity)<m.quantity)fail('Tüketim stoğu yetersiz.');}
   }
   const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date()),number=parseInt(id.replaceAll('-','').slice(0,7),16)+1;
   t.state='stock-sending';await saveOperation(folder+'/'+id+'.json',t);
   await c.call('DahiliStokHareketKaydetV2',{evraklar:[{satirlar:t.expected.map((m:any,i:number)=>({sth_tarih:date,sth_belge_tarih:date,sth_evrakno_seri:'MCIP',sth_evrakno_sira:number,sth_satirno:i,sth_belge_no:'MO'+id.replaceAll('-','').slice(0,18),sth_tip:m.type,sth_cins:7,sth_evraktip:7,sth_normal_iade:0,sth_stok_kod:m.code,sth_miktar:m.quantity,sth_birim_pntr:1,sth_giris_depo_no:m.type===0?m.depot:0,sth_cikis_depo_no:m.type===1?m.depot:0,sth_isemri_gider_kodu:t.input.job,sth_aciklama:'MCi '+id,sth_tutar:0}))}]});
   view=await inspect(c,t);if(view.action!=='reconcile')fail('Stok sonucu doğrulanamadı. Yeniden göndermeyin.');
  }
  t.state='done';t.recoveredAt=new Date().toISOString();t.result={job:t.input.job,operation:view.operation,quantity:t.input.quantity,receipt:view.slips[0].OpT_Guid,stockMovements:view.added,message:'Bildirim kayıtlarla doğrulanarak tamamlandı.'};await saveOperation(folder+'/'+id+'.json',t);return t.result;
 }finally{await release();}
}
