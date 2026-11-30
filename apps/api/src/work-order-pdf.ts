import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import {join,resolve} from 'node:path';
export type FormKind='blank'|'semi'|'fason'|'uncoated';
export const formTitles:Record<FormKind,string>={blank:'Blank Üretim İş Emri Formu',semi:'Yarı Mamul Üretim İş Emri Formu',fason:'Kaplama İş Emri Formu',uncoated:'Kaplamasız Mamul İş Emri Formu'};
export const specialCode=(code:string)=>/^181/.test(code)||/^\d{10}(?:-(?:ICA|ICAR|ICR))?(?:-L)?(?:-(?:YM|BL))?$/.test(code);
export function defaultForm(data:any):FormKind{const output=data.materials.find((m:any)=>Number(m.kind)===1);if(!output)return 'fason';if(/-BL(?:-|$)/i.test(output.code)||/blank/i.test(output.name))return 'blank';if(Number(output.stockKind)===3)return 'semi';return /^18[0234]\d{3}0/.test(output.code)?'uncoated':'fason';}
const fmt=(v:unknown)=>Number(v??0).toLocaleString('tr-TR',{maximumFractionDigits:5});
const date=(v:unknown)=>v?new Date(String(v)).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}):'—';
export function operationPlaceForForm(o:any):string{
 const group=o.workCenterGroup?[o.workCenterGroup,o.workCenterGroupName].filter(Boolean).join(' · '):'';
 const center=o.center?[o.center,o.centerName].filter(Boolean).join(' · '):'';
 if(center)return [group,center,o.machine?'Makine: '+o.machine:''].filter(Boolean).join('\n');
 if(group)return group;
 return 'Üretim yeri tanımlanmamış';
}
export async function workOrderPdf(data:any,kind:FormKind){
 const regular=join(process.env.WINDIR??'C:/Windows','Fonts','arial.ttf'),bold=join(process.env.WINDIR??'C:/Windows','Fonts','arialbd.ttf');
 const doc=new PDFDocument({size:'A4',margin:28,bufferPages:true,font:regular,info:{Title:formTitles[kind]+' · '+data.job,Author:'MCi Planlama Yönetimi'}});
 doc.registerFont('Regular',regular);doc.registerFont('Bold',bold);
 const chunks:Buffer[]=[];const done=new Promise<Buffer>((resolve,reject)=>{doc.on('data',c=>chunks.push(c));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject)});
 const left=28,width=539,bottom=790;let y=28;
 const text=(s:unknown,x:number,top:number,w:number,size=8.5,b=false)=>{doc.font(b?'Bold':'Regular').fontSize(size).fillColor('#172039').text(String(s??''),x,top,{width:w,lineGap:2});};
 const next=()=>{doc.addPage();y=32;text(formTitles[kind]+' · '+data.job,left,y,width,10,true);y+=26;};
 const ensure=(h:number)=>{if(y+h>bottom)next();};
 const band=(title:string)=>{ensure(30);doc.rect(left,y,width,20).fill('#dce8f7');text(title,left+7,y+4,width-14,9,true);y+=21;};
 const table=(headers:string[],rows:string[][],widths:number[])=>{
  const header=()=>{ensure(30);let x=left;doc.rect(left,y,width,22).fill('#eef2f8');headers.forEach((h,n)=>{text(h,x+4,y+5,widths[n]-8,7.5,true);x+=widths[n]});y+=24;};header();
  for(const row of rows){doc.font('Regular').fontSize(8);const h=Math.max(20,...row.map((v,n)=>doc.heightOfString(v,{width:widths[n]-8,lineGap:2})+10));if(y+h>bottom){next();header();}let x=left;row.forEach((v,n)=>{text(v,x+4,y+5,widths[n]-8,8);x+=widths[n]});y+=h;doc.moveTo(left,y).lineTo(left+width,y).strokeColor('#c9d5e5').lineWidth(.5).stroke();}
  y+=8;
 };
 try{
  const qr=await QRCode.toBuffer(String(data.job),{width:180,margin:0});
  doc.image(resolve('apps/web/public/brand/mci-logo.png'),left,30,{fit:[150,65]});doc.image(qr,195,30,{width:60,height:60});
  text(formTitles[kind],275,30,292,12,true);text('İş emri: '+data.job,275,54,292,11,true);text('İş emri tarihi: '+date(data.header?.is_BaslangicTarihi??data.header?.is_create_date),275,74,292,8);text('Teslim: '+date(data.header?.is_Emri_PlanBitisTarihi),275,88,292,8);y=105;
  if(data.special||data.jobs.some((j:any)=>specialCode(j.code))||data.orders?.some((o:any)=>specialCode(o.orderProductCode??''))){doc.rect(left,y,width,34).fill('#fff0e9');text('ÖZEL ÜRÜNDÜR',left+8,y+5,width-16,22,true);y+=44;}
  const info=(label:string,value:unknown)=>{const content=String(value??'—');doc.font('Regular').fontSize(9);const h=Math.max(16,doc.heightOfString(content,{width:425,lineGap:2})+5);ensure(h);text(label,left,y,105,9,true);text(content,left+110,y,429,9);y+=h;};
  const outputs=data.materials.filter((m:any)=>Number(m.kind)===1);
  for(const p of outputs){info('Ürün kodu',p.code);info('Ürün adı',p.name);info('Kısa / sipariş kodu',p.orderCode||'—');}
  if(data.orders?.length){info('Müşteri',Array.from(new Set(data.orders.map((o:any)=>o.customer))).join(' · '));info('Sipariş / miktar',data.orders.map((o:any)=>o.series+' '+o.number+'/'+o.line+' · '+fmt(o.quantity)+' adet').join('\n'));info('Sipariş tarihi',data.orders.map((o:any)=>date(o.date)).join(' · '));}
  else info('Bağlı sipariş','Bağlı sipariş kaydı bulunamadı');
  info('PLANLAMA NOTU:',data.header?.is_Aciklama??'');
  if(data.notes)info('Özel açıklama',data.notes);y+=8;
  band('HAMMADDE / ÜRETİM VE TÜKETİM BİLGİSİ');
  table(['Tür','Stok kodu','Malzeme adı','Döküm no','Miktar','Birim'],data.materials.map((m:any)=>[Number(m.kind)===1?'ÜRETİM':'TÜKETİM',m.code,m.name??'', '',fmt(m.quantity),m.unit??'']),[47,126,199,47,58,62]);
  band('HAMMADDE VE SARF MALZEME AÇIKLAMALARI');ensure(29);doc.rect(left,y,width,24).strokeColor('#c9d5e5').stroke();y+=34;
  band('İŞ AKIŞ BİLGİSİ');table(['Safha','Operasyon adı','İş merkezi / grup / makine','Toplam süre'],data.operations.map((o:any)=>[String(o.phase),o.operationName||o.operation,operationPlaceForForm(o),fmt((Number(o.setup??0)+Number(o.duration??0))/60)+' dk']),[37,222,186,94]);
  if(!data.operations.length){text('Rota planı bulunamadı.',left,y,width,9);y+=25;}
  if(kind==='blank'||kind==='semi'){
   band('OPERASYON GERÇEKLEŞME / SAHA KAYDI');
   table(['Safha','Operasyon','Giren','Hatalı','Çıkan','Hata kodu','Sorumlu','Başlama / bitiş','Süre'],data.operations.map((o:any)=>[String(o.phase),o.operationName||o.operation,'','','','','','','']),[30,139,35,35,35,45,57,82,41]);
   ensure(20);text('Kontrol: __________________',left,y,260,10);text('Onay: __________________',left+300,y,239,10);y+=25;
  }
  const range=doc.bufferedPageRange();for(let n=range.start;n<range.start+range.count;n++){doc.switchToPage(n);text('MCi Planlama Yönetimi · '+data.firm,left,800,400,7);text(`${n+1} / ${range.count}`,510,800,55,7);}
  doc.end();return await done;
 }catch(e){doc.destroy();throw e;}
}
