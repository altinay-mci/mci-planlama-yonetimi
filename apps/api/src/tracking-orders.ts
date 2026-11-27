import {ConflictException} from '@nestjs/common';

type Reader={read:(sql:string)=>Promise<any[]>};
const source="dbo.SIPARISLER s LEFT JOIN dbo.STOKLAR p ON p.sto_kod=s.sip_stok_kod WHERE s.sip_iptal=0 AND s.sip_kapat_fl=0 AND s.sip_tip=0 AND s.sip_miktar>s.sip_teslim_miktar AND p.sto_cins=4 AND p.sto_iptal=0";
const numeric=(value:unknown)=>{const n=Number(value);if(!Number.isFinite(n))throw new Error('Geçersiz sipariş miktarı');return n;};
// Refresh every open sales line together, so shared-stock priorities still use all orders.
export async function readTrackingOrders(client:Reader){
 const count=numeric((await client.read('SELECT COUNT_BIG(*) n FROM '+source))[0].n);
 if(count>300000)throw new Error('Sipariş okuma sınırı aşıldı');
 const rows:any[]=[];
 for(let offset=0;offset<count;offset+=1000){
  const page=await client.read('SELECT s.sip_Guid,s.sip_evrakno_seri,s.sip_evrakno_sira,s.sip_satirno,s.sip_musteri_kod,s.sip_stok_kod,s.sip_tarih,s.sip_teslim_tarih,s.sip_miktar,s.sip_teslim_miktar,s.sip_birim_pntr,s.sip_cins,s.sip_firmano,s.sip_subeno,p.sto_isim,p.sto_kisa_ismi,p.sto_cins,p.sto_iptal FROM '+source+` ORDER BY s.sip_Guid OFFSET ${offset} ROWS FETCH NEXT 1000 ROWS ONLY`);
  if(page.length!==Math.min(1000,count-offset))throw new ConflictException('Siparişler okuma sırasında değişti; yeniden deneniyor.');
  rows.push(...page);
 }
 return rows.filter(o=>Number(o.sto_cins)===4).map(o=>({stockKind:Number(o.sto_cins),id:o.sip_Guid,series:o.sip_evrakno_seri,sequence:numeric(o.sip_evrakno_sira),line:numeric(o.sip_satirno),customerCode:o.sip_musteri_kod,firm:numeric(o.sip_firmano),branch:numeric(o.sip_subeno),kind:numeric(o.sip_cins),number:o.sip_evrakno_seri+' '+o.sip_evrakno_sira+'/'+o.sip_satirno,customer:o.sip_musteri_kod,notes:'',code:o.sip_stok_kod,name:o.sto_isim,shortName:o.sto_kisa_ismi,date:String(o.sip_tarih).slice(0,10),due:String(o.sip_teslim_tarih).slice(0,10),quantity:numeric(o.sip_miktar),delivered:numeric(o.sip_teslim_miktar),remaining:numeric(o.sip_miktar)-numeric(o.sip_teslim_miktar),...(numeric(o.sip_birim_pntr)!==1?{issue:'Sipariş birim dönüşümü gerekli.'}:o.sto_cins==null||![3,4].includes(Number(o.sto_cins))||Boolean(o.sto_iptal)?{issue:'Bu kalem üretim stok kapsamı dışında; stok hazırlığı doğrulanamadı.'}:{})}));
}

export class TrackingOrdersCache{
 private cached?:{revision:number;readAt:string;orders:any[];expires:number};
 private pending?:{revision:number;promise:Promise<NonNullable<TrackingOrdersCache['cached']>>};
 async get(revision:number,load:()=>Promise<any[]>,force=false){
  if(this.pending?.revision===revision)return this.pending.promise;
  if(!force&&this.cached?.revision===revision&&this.cached.expires>Date.now())return this.cached;
  const task={revision,promise:Promise.resolve().then(load).then(orders=>{
   const result={revision,orders,readAt:new Date().toISOString(),expires:Date.now()+3000};
   if(this.pending===task)this.cached=result;
   return result;
  }).finally(()=>{if(this.pending===task)this.pending=undefined;})};
  this.pending=task;return task.promise;
 }
}
