import {BadRequestException,ConflictException,Injectable} from '@nestjs/common';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {MikroApiService} from './mikro-api.service.js';
import {ReceiptSqlService} from './receipt-sql.service.js';
import {sqlText} from './mikro-transfer.model.js';
import {materialSearchSql,type MaterialFilter} from './material-search.js';
type Client={revision:number;read:(sql:string)=>Promise<any[]>;call:(method:string,payload:Record<string,unknown>)=>Promise<any>};
type Edit={kind:'receipt'|'material';id:string;job:string;completed?:number;defective?:number;code?:string;quantity?:number;reason:string};
const guid=(s:string)=>String(s??'').replace(/^\{([0-9a-f-]+)\}$/i,'$1');
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const flag=(v:unknown)=>v===true||v===1||v==='1'||String(v).toLowerCase()==='true';
const equal=(a:unknown,b:unknown)=>Math.abs(Number(a)-Number(b))<1e-7;
@Injectable()
export class WorkOrderEditsService{
 private readonly file='.local/planning/work-order-edits.json';
 constructor(private readonly mikro:MikroApiService,private readonly receiptSql:ReceiptSqlService){}
 private async tickets():Promise<any[]>{try{return JSON.parse(await readFile(this.file,'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e}}
 private async save(rows:any[]){await mkdir('.local/planning',{recursive:true});await writeFile(this.file+'.tmp',JSON.stringify(rows,null,2));await rename(this.file+'.tmp',this.file)}
 async materials(q:string,role:string){return this.mikro.transferSession(role,undefined,async c=>c.read(`SELECT TOP 100 sto_kod code,sto_isim name,sto_birim1_ad unit FROM dbo.STOKLAR WHERE sto_iptal=0 AND sto_cins IN(3,4,11) AND (sto_kod LIKE ${sqlText('%'+q.replace(/[!%_\[\]]/g,'!$&')+'%')} ESCAPE '!' OR sto_isim LIKE ${sqlText('%'+q.replace(/[!%_\[\]]/g,'!$&')+'%')} ESCAPE '!') ORDER BY sto_kod`))}
 async searchMaterials(filter:MaterialFilter,role:string){return this.mikro.transferSession(role,undefined,async c=>{
  const sql=materialSearchSql(filter),counts:Record<string,number>={finished:0,semi:0,blank:0,raw:0};
  for(const r of await c.read(sql.counts))counts[r.kind]=Number(r.count);
  const total=filter.kind==='all'?Object.values(counts).reduce((n,v)=>n+v,0):counts[filter.kind];
  const page=Math.min(filter.page,Math.max(1,Math.ceil(total/50)));
  return {rows:await c.read(sql.rows(page)),counts,total,page,pageSize:50};
 })}
 private async source(c:Client,input:Edit){
  const jobs=await c.read(`SELECT is_Guid,is_EmriDurumu,is_kilitli FROM dbo.ISEMIRLERI WHERE is_iptal=0 AND is_Kod=${sqlText(input.job)}`);
  if(jobs.length!==1||Number(jobs[0].is_EmriDurumu)===2||flag(jobs[0].is_kilitli))throw new BadRequestException('İş emri kapalı, kilitli veya bulunamadı.');
  const table=input.kind==='receipt'?'URETIM_OPERASYON_HAREKETLERI':'URETIM_MALZEME_PLANLAMA',prefix=input.kind==='receipt'?'OpT':'upl';
  const rows=await c.read(`SELECT *,CONVERT(varchar(33),${prefix}_lastup_date,126) editVersion FROM dbo.${table} WHERE ${prefix}_iptal=0 AND ${prefix}_Guid=${sqlText(input.id)} AND ${input.kind==='receipt'?'OpT_IsEmriKodu':'upl_isemri'}=${sqlText(input.job)}`);
  if(rows.length!==1)throw new BadRequestException('İş emrine bağlı satır bulunamadı.');const row=rows[0];
  if(flag(row[prefix+'_kilitli']))throw new BadRequestException('Kilitli satır değiştirilemez.');
  if(input.kind==='material'){
   if(Number(row.upl_uretim_tuket)!==0)throw new BadRequestException('Yalnız tüketilen malzeme düzenlenebilir.');
   const stocks=await c.read(`SELECT sto_kod,sto_cins,sto_birim1_ad FROM dbo.STOKLAR WHERE sto_iptal=0 AND sto_kod IN(${sqlText(row.upl_kodu)},${sqlText(input.code!)})`);
   const before=stocks.find(s=>s.sto_kod===row.upl_kodu),after=stocks.find(s=>s.sto_kod===input.code);
   if(!before||!after||stocks.some(s=>![3,4,11].includes(Number(s.sto_cins))))throw new BadRequestException('Hammadde, yarı mamul veya mamul stok kartı seçin.');
   if(before.sto_birim1_ad!==after.sto_birim1_ad)throw new BadRequestException('Yeni malzemenin birimi mevcut satırla aynı olmalı.');
   const consumed=await c.read(`SELECT COUNT(*) count FROM dbo.STOK_HAREKETLERI WHERE sth_iptal=0 AND sth_isemri_gider_kodu=${sqlText(input.job)}`);
   const production=await c.read(`SELECT COUNT(*) count FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_IsEmriKodu=${sqlText(input.job)} AND (OpT_TamamlananMiktar>0 OR Opt_BozukMiktar>0)`);
   if(Number(consumed[0]?.count)>0||Number(production[0]?.count)>0)throw new BadRequestException('Bu iş emrinde üretim/tüketim başlamış. Malzeme değişikliğini Mikro üzerinden yapın.');
   if(!equal(row.upl_sarfmiktari,row.upl_miktar))throw new BadRequestException('Özel sarf katsayısı bulunan satırı Mikro üzerinden düzenleyin.');
   if(Number(row.upl_rezervasyon_miktari)>Number(input.quantity))throw new BadRequestException('Miktar mevcut rezervasyonun altında olamaz.');
   if(Number(row.upl_rezerveden_teslim_edilen)>0)throw new BadRequestException('Teslim edilen malzeme Mikro üzerinden düzeltilmeli.');
   const outputs=await c.read(`SELECT upl_kodu FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_iptal=0 AND upl_uretim_tuket=1 AND upl_isemri=${sqlText(input.job)}`);
   if(outputs.some(o=>o.upl_kodu===input.code))throw new BadRequestException('Üretilen ürün kendi tüketim malzemesi olarak seçilemez.');
   if(row.upl_kodu!==input.code&&Number(row.upl_rezervasyon_miktari)>0)throw new BadRequestException('Önce mevcut malzemenin rezervasyonunu kaldırın.');
   const duplicate=await c.read(`SELECT upl_Guid FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_iptal=0 AND upl_uretim_tuket=0 AND upl_isemri=${sqlText(input.job)} AND upl_kodu=${sqlText(input.code!)} AND upl_Guid<>${sqlText(input.id)}`);
   if(duplicate.length)throw new BadRequestException('Bu malzeme iş emrinde başka bir satırda zaten var.');
   return {row,jobs,stocks,outputs};
  }
  const product=await c.read(`SELECT sto_birim1_ad unit FROM dbo.STOKLAR WHERE sto_kod=${sqlText(row.OpT_UrunKodu)} AND sto_iptal=0`);
  if(!/^(ADET|AD|PCS)$/i.test(String(product[0]?.unit??'').trim()))throw new BadRequestException('Adet birimli ürün fişi seçin.');
  const voucher=await c.read(`SELECT * FROM dbo.URETIM_OPERASYON_HAREKETLERI WHERE OpT_iptal=0 AND OpT_firmano=${Number(row.OpT_firmano)} AND OpT_subeno=${Number(row.OpT_subeno)} AND OpT_EvrakNoSeri=${sqlText(row.OpT_EvrakNoSeri)} AND OpT_EvrakNoSira=${Number(row.OpT_EvrakNoSira)} ORDER BY OpT_Guid`);
  return {row,jobs,voucher};
 }
 private payload(source:any,input:Edit){
  const row=source.row;
  if(input.kind==='material')return {upl_Guid:guid(row.upl_Guid),upl_kodu:input.code,upl_miktar:input.quantity,upl_sarfmiktari:input.quantity};
  const result:Record<string,unknown>={OpT_Guid:guid(row.OpT_Guid),OpT_TamamlananMiktar:input.completed,Opt_BozukMiktar:input.defective};
  for(const [base,value] of [['TamamlananMiktar',input.completed],['BozukMiktar',input.defective]] as const){const primary=Number(row[base==='TamamlananMiktar'?'OpT_'+base:'Opt_'+base]);for(let n=2;n<=4;n++){const key='Opt_'+base+n;const previous=Number(row[key]);if(previous!==0&&!equal(primary,previous))throw new BadRequestException('Çok birimli fiş dönüşümü Mikro üzerinden düzeltilmeli.');result[key]=previous!==0?value:0;}}
  return result;
 }
 async preview(input:Edit,role:string){if(input.kind==='receipt')return this.receiptSql.preview(input as any,role);return this.mikro.transferSession(role,undefined,async c=>{
  const source=await this.source(c,input),patch=this.payload(source,input),row=source.row;
  if(input.kind==='receipt'&&equal(row.OpT_TamamlananMiktar,input.completed)&&equal(row.Opt_BozukMiktar,input.defective)||input.kind==='material'&&row.upl_kodu===input.code&&equal(row.upl_miktar,input.quantity))throw new BadRequestException('Değişiklik yapılmadı.');
  const ticket={token:randomUUID(),input,revision:c.revision,fingerprint:hash(source),expires:Date.now()+600000,status:'pending',before:input.kind==='receipt'?{completed:Number(row.OpT_TamamlananMiktar),defective:Number(row.Opt_BozukMiktar),series:row.OpT_EvrakNoSeri,number:row.OpT_EvrakNoSira,line:row.OpT_EvrakSatirNo}:{code:row.upl_kodu,quantity:Number(row.upl_miktar),unit:source.stocks?.find((s:any)=>s.sto_kod===row.upl_kodu)?.sto_birim1_ad},patch};
  const tickets=await this.tickets();if(tickets.some(t=>t.input.id===input.id&&['sending','uncertain'].includes(t.status)))throw new ConflictException('Önceki düzeltmenin sonucu belirsiz. Mikro kaydını kontrol edin.');tickets.push(ticket);await this.save(tickets);return ticket;
 })}
 async confirm(token:string,role:string){if(await this.receiptSql.hasTicket(token))return this.receiptSql.confirm(token,role);return this.mikro.transferSession(role,undefined,async c=>{
  const tickets=await this.tickets(),ticket=tickets.find(t=>t.token===token);if(!ticket)throw new BadRequestException('Düzeltme onayı bulunamadı.');if(ticket.status==='done')return ticket.result;
  if(ticket.status!=='pending'||ticket.expires<Date.now()||ticket.revision!==c.revision)throw new ConflictException('Onay geçersiz veya kullanılmış. Yeniden kontrol edin.');
  const input:Edit=ticket.input;if(input.kind==='receipt')throw new ConflictException('Fiş düzeltmesi SQL yöntemine geçti. Değişikliği yeniden kontrol edin.');const source=await this.source(c,input);if(hash(source)!==ticket.fingerprint)throw new ConflictException('Mikro kaydı değişmiş. Yeni değerleri tekrar kontrol edin.');
  ticket.status='sending';await this.save(tickets);
  try{
   await c.call('KayitKaydetV2',{Tablo:[{No:'59',KayitTipi:'1'}],Kayit:[ticket.patch]});
   const row=(await c.read(`SELECT * FROM dbo.URETIM_MALZEME_PLANLAMA WHERE upl_Guid=${sqlText(input.id)} AND upl_iptal=0`))[0];
   if(!row||row.upl_kodu!==input.code||!equal(row.upl_miktar,input.quantity))throw new ConflictException('Düzeltme sonucu Mikro’dan doğrulanamadı. Yeniden göndermeden kayıtları kontrol edin.');
   ticket.status='done';ticket.result={message:'İş emrinin malzeme planı güncellendi. Ana reçete korunmuştur.',job:input.job};await this.save(tickets);return ticket.result;
  }catch(error){ticket.status='uncertain';if(error instanceof Error&&error.message.startsWith('Mikro işlemi reddetti:')){try{if(hash(await this.source(c,input))===ticket.fingerprint)ticket.status='rejected';}catch{}}ticket.error=error instanceof Error?error.message:'Sonuç belirsiz';await this.save(tickets);throw error}
 })}
}
