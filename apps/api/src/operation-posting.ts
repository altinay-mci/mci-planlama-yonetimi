import {acquireOperationLock} from './operation-lock.js';
import {BadRequestException,ConflictException} from '@nestjs/common';
import {mkdir,readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export type Client={revision:number;read:(sql:string)=>Promise<any[]>;call:(method:string,payload:Record<string,unknown>)=>Promise<any>};
export type OperationInput={id:string;job:string;routeId:string;quantity:number};
const q=(s:string)=>"N'"+s.replaceAll("'","''")+"'";
const guid=(s:unknown)=>String(s??'').replace(/[{}]/g,'').toLowerCase();
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const fail=(s:string):never=>{throw new ConflictException(s);};
export const folder='.local/planning/operation-postings';
export async function saveOperation(file:string,ticket:any){
 const tmp=file+'.tmp';await writeFile(tmp,JSON.stringify(ticket,null,2));await rename(tmp,file);
}
export async function pendingOperations(job:string){
 await mkdir(folder,{recursive:true});const tickets=[];
 for(const name of await readdir(folder)){if(!name.endsWith('.json'))continue;const t=JSON.parse(await readFile(folder+'/'+name,'utf8'));if(t.input?.job===job&&t.state!=='done')tickets.push(t);}
 return tickets;
}
export async function assertNoPendingOperation(job:string){
 if((await pendingOperations(job)).length)fail('Bu iş emrinde sonucu belirsiz bildirim var. Önce Bildirim kurtarma ekranından uzlaştırın.');
}

// One explicit operation record, followed by a separately verified production voucher.
// Never retry a write with an unknown outcome automatically.
export async function postOperation(c:Client,input:OperationInput){
 if(!/^[a-f0-9-]{36}$/i.test(input.id)||!/^[a-f0-9-]{36}$/i.test(input.routeId)||!input.job||input.job.length>25||!Number.isInteger(input.quantity)||input.quantity<=0)throw new BadRequestException('Geçersiz operasyon bildirimi.');
 await mkdir(folder,{recursive:true});
 const file=folder+'/'+input.id+'.json';
 const release=await acquireOperationLock(folder,input.job);
 try{
  let ticket:any;try{ticket=JSON.parse(await readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
  if(ticket){if(ticket.signature!==hash({input,revision:c.revision}))fail('Bildirim hedefi veya içeriği değişti.');if(ticket.state==='done')return ticket.result;fail('Önceki bildirimin sonucu belirsiz. Tekrar göndermeden Mikro kayıtlarını kontrol edin.');}
  await assertNoPendingOperation(input.job);
  const job=q(input.job),note='MCi '+input.id,reference='MO'+input.id.replaceAll('-','').slice(0,18);
  const headers=await c.read(`SELECT is_Kod,is_EmriDurumu,is_kilitli FROM dbo.ISEMIRLERI WHERE is_Kod=${job} AND is_iptal=0`);
  if(headers.length!==1||Number(headers[0].is_EmriDurumu)!==1||headers[0].is_kilitli)fail('İş emri aktif ve kilitsiz olmalı.');
  const readRoutes=()=>c.read(`SELECT * FROM dbo.URETIM_ROTA_PLANLARI WHERE RtP_IsEmriKodu=${job} AND RtP_iptal=0 ORDER BY RtP_Guid`);
  const routes=await readRoutes(),route=routes.find(r=>guid(r.RtP_Guid)===guid(input.routeId));
  if(!route||route.RtP_kilitli||route.RtP_Kapandi_fl||!route.RtP_PlanlananIsMerkezi)fail('Operasyon, iş merkezi veya açık rota doğrulanamadı.');
  const prior=Number(route.RtP_TamamlananMiktar),total=prior+input.quantity;
  if(total>Number(route.RtP_PlanlananMiktar))fail('Bildirim planlanan adedi aşıyor.');
  const flags=await c.read(`SELECT Op_UrunGirisOlustur,Op_UretimeSevkOlustur FROM dbo.URETIM_OPERASYONLARI WHERE Op_Kodu=${q(route.RtP_OperasyonKodu)} AND Op_iptal=0`);
  if(flags.length!==1)fail('Operasyon tanımı doğrulanamadı.');
  const terminal=Number(route.RtP_SonrakiSafhaNo)===0,stock=Boolean(flags[0].Op_UrunGirisOlustur);
  if(stock!==Boolean(flags[0].Op_UretimeSevkOlustur)||stock&&!terminal)fail('Bu operasyonun stok politikası desteklenmiyor; giriş ve tüketim birlikte son aşamada olmalı.');
  if(routes.some(r=>Number(r.RtP_SonrakiSafhaNo)===Number(route.RtP_OperasyonSafhaNo)&&Number(r.RtP_TamamlananMiktar)<total))fail('Önceki operasyon bu miktarı karşılamıyor.');
  const materials=await c.read(`SELECT upl_kodu,upl_uretim_tuket,upl_miktar,upl_depno FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_isemri=${job} AND upl_iptal=0 ORDER BY upl_Guid`);
  const outputs=materials.filter(m=>Number(m.upl_uretim_tuket)===1);
  if(outputs.length!==1||outputs[0].upl_kodu!==route.RtP_UrunKodu||Number(outputs[0].upl_miktar)<=0)fail('Tek çıktılı ürün planı doğrulanamadı.');
  const movements=()=>c.read(`SELECT sth_Guid,sth_stok_kod,sth_tip,sth_cins,sth_miktar,sth_giris_depo_no,sth_cikis_depo_no,sth_belge_no FROM dbo.STOK_HAREKETLERI WHERE sth_isemri_gider_kodu=${job} AND sth_iptal=0 ORDER BY sth_Guid`);
  const beforeMoves=await movements();
  const expected=stock?materials.map(m=>({code:m.upl_kodu,type:Number(m.upl_uretim_tuket)===1?0:1,quantity:Number(m.upl_miktar)*input.quantity/Number(outputs[0].upl_miktar),depot:Number(m.upl_depno)})):[];
  if(stock){
   const done=beforeMoves.filter(m=>m.sth_stok_kod===route.RtP_UrunKodu&&Number(m.sth_cins)===7).reduce((n,m)=>n+(Number(m.sth_tip)===0?1:-1)*Number(m.sth_miktar),0);
   if(Math.abs(done-prior)>1e-7)fail('Son operasyon ile stok girişi farklı; mevcut kayıtlar uzlaştırılmalı.');
   for(const m of expected){
    if(m.type===1&&m.depot===0){
     const defaults=await c.read(`SELECT DISTINCT u.uru_ongorulendepo depot FROM dbo.URUNLER u JOIN dbo.DEPOLAR d ON d.dep_no=u.uru_ongorulendepo AND d.dep_iptal=0 WHERE u.uru_stok_kod=${q(m.code)} AND u.uru_iptal=0 AND u.uru_ongorulendepo>0`);
     if(defaults.length===1)m.depot=Number(defaults[0].depot);
     else fail(m.code+': tüketim deposu boş; ürün kartında tek bir geçerli depo tanımlayın.');
    }
    if(!Number.isInteger(m.depot)||m.depot<0||!Number.isFinite(m.quantity)||m.quantity<=0)fail('Malzeme miktarı veya deposu doğrulanamadı.');
    const card=await c.read(`SELECT sto_birim1_ad,sto_detay_takip FROM dbo.STOKLAR WHERE sto_kod=${q(m.code)} AND sto_iptal=0`);
    if(card.length!==1||!['ADET','AD','PCS'].includes(String(card[0].sto_birim1_ad).trim().toUpperCase())||Number(card[0].sto_detay_takip)!==0)fail('Yalnız takip detayı olmayan adet birimli malzemeler destekleniyor.');
    if(m.depot!==0&&(await c.read(`SELECT dep_no FROM dbo.DEPOLAR WHERE dep_no=${m.depot} AND dep_iptal=0`)).length!==1)fail('Malzeme deposu bulunamadı.');
    if(m.type===1){const balance=await c.read(`SELECT COALESCE(SUM(CASE WHEN sth_tip IN(0,2) AND sth_giris_depo_no=${m.depot} THEN sth_miktar ELSE 0 END-CASE WHEN sth_tip IN(1,2) AND sth_cikis_depo_no=${m.depot} THEN sth_miktar ELSE 0 END),0) quantity FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_cins NOT IN(9,15) AND sth_tarih<=GETDATE() AND sth_stok_kod=${q(m.code)}`);if(Number(balance[0]?.quantity)<m.quantity)fail(m.code+': tüketim deposunda yeterli stok yok. Depo eşlemesini doğrulayın.');}
   }
  }
  if((await c.read(`SELECT OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE Opt_aciklama=${q(note)} AND OpT_iptal=0`)).length)fail('Bu bildirim Mikro’da mevcut; yerel onay kaydı olmadan yeniden gönderilemez.');
  const number=parseInt(input.id.replaceAll('-','').slice(0,7),16)+1;
  if((await c.read(`SELECT OpT_Guid FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_EvrakNoSeri=N'MCIO' AND OpT_EvrakNoSira=${number} AND OpT_iptal=0`)).length)fail('Bildirim evrak numarası kullanımda.');
  const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T'),date=now.slice(0,10);
  ticket={signature:hash({input,revision:c.revision}),input,state:'sending',routes,beforeMoves,expected,materials};await writeFile(file,JSON.stringify(ticket,null,2),{flag:'wx'});
  await c.call('KayitKaydetV2',{Tablo:[{No:'141',KayitTipi:'0'}],Kayit:[{OpT_Guid:input.id,OpT_baslamatarihi:now,OpT_bitis_tarihi:now,OpT_EvrakNoSeri:'MCIO',OpT_EvrakNoSira:number,OpT_EvrakSatirNo:0,OpT_IsEmriKodu:input.job,OpT_UrunKodu:route.RtP_UrunKodu,OpT_RotaPlan_uid:guid(route.RtP_Guid),OpT_OperasyonSafhaNo:Number(route.RtP_OperasyonSafhaNo),OpT_OperasyonKodu:route.RtP_OperasyonKodu,OpT_ismerkezi:route.RtP_PlanlananIsMerkezi,OpT_TamamlananMiktar:input.quantity,Opt_aciklama:note}]});
  const slips=await c.read(`SELECT OpT_Guid,OpT_RotaPlan_uid,OpT_TamamlananMiktar FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_IsEmriKodu=${job} AND Opt_aciklama=${q(note)} AND OpT_iptal=0`);
  const afterRoutes=await readRoutes();
  if(slips.length!==1||guid(slips[0].OpT_RotaPlan_uid)!==guid(route.RtP_Guid)||Number(slips[0].OpT_TamamlananMiktar)!==input.quantity||afterRoutes.length!==routes.length||afterRoutes.some(r=>Number(r.RtP_TamamlananMiktar)!==(guid(r.RtP_Guid)===guid(route.RtP_Guid)?total:Number(routes.find(b=>guid(b.RtP_Guid)===guid(r.RtP_Guid))?.RtP_TamamlananMiktar))))fail('Operasyon sonucu tek aşama olarak doğrulanamadı; yeniden bildirmeyin.');
  if(hash(await movements())!==hash(beforeMoves))fail('Operasyon kaydı beklenmedik stok hareketi oluşturdu; yeniden bildirmeyin.');
  if(stock){
   ticket.state='stock-sending';await saveOperation(file,ticket);
   await c.call('DahiliStokHareketKaydetV2',{evraklar:[{satirlar:expected.map((m,i)=>({sth_tarih:date,sth_belge_tarih:date,sth_evrakno_seri:'MCIP',sth_evrakno_sira:number,sth_satirno:i,sth_belge_no:reference,sth_tip:m.type,sth_cins:7,sth_evraktip:7,sth_normal_iade:0,sth_stok_kod:m.code,sth_miktar:m.quantity,sth_birim_pntr:1,sth_giris_depo_no:m.type===0?m.depot:0,sth_cikis_depo_no:m.type===1?m.depot:0,sth_isemri_gider_kodu:input.job,sth_aciklama:note,sth_tutar:0}))}]});
  }
  const afterMoves=await movements(),old=new Set(beforeMoves.map(m=>guid(m.sth_Guid))),added=afterMoves.filter(m=>!old.has(guid(m.sth_Guid)));
  if(hash(afterMoves.filter(m=>old.has(guid(m.sth_Guid))))!==hash(beforeMoves))fail('Önceki stok hareketleri değişti; işlemi kontrol edin.');
  if(added.length!==expected.length||expected.some(m=>added.filter(a=>a.sth_stok_kod===m.code&&Number(a.sth_tip)===m.type&&Number(a.sth_cins)===7&&Math.abs(Number(a.sth_miktar)-m.quantity)<1e-7&&Number(a[m.type===0?'sth_giris_depo_no':'sth_cikis_depo_no'])===m.depot&&a.sth_belge_no===reference).length!==1))fail('Üretim giriş/tüketim fişi doğrulanamadı; tekrar göndermeyin.');
  ticket.state='done';ticket.result={job:input.job,operation:route.RtP_OperasyonKodu,quantity:input.quantity,receipt:slips[0].OpT_Guid,stockMovements:added};await saveOperation(file,ticket);return ticket.result;
 }finally{await release();}
}
