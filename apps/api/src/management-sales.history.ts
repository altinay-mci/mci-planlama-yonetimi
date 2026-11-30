import {unspecified} from './management-sales.model.js';
import type {LocalSalesProduct} from './management-sales.source.js';

// The old planning copy contains cumulative movement quantities, not invoices.
// Keep it separate from SalesFact: there is no transaction date, money or address.
export function historicalSalesQuantities(saved:any,products:LocalSalesProduct[]){
 if(!saved||!Array.isArray(saved.items)||!saved.netSales||typeof saved.netSales!=='object'||Array.isArray(saved.netSales)||!Number.isFinite(Date.parse(saved.readAt)))throw Error('Geçmiş satış miktarı kopyası doğrulanamadı.');
 const entries=Object.entries(saved.netSales);if(entries.length>250000)throw Error('Geçmiş satış miktarı sınırı aşıldı.');
 const items=new Map<string,any>();for(const item of saved.items){if(!item||typeof item.code!=='string'||items.has(item.code))throw Error('Geçmiş ürün kartı doğrulanamadı.');items.set(item.code,item)}
 const local=new Map(products.map(p=>[p.code,p]));let excluded=0;
 const rows=entries.flatMap(([code,value])=>{
  if(typeof value!=='number'||!Number.isFinite(value))throw Error('Geçmiş satış miktarı geçersiz.');
  const item=items.get(code);if(item?.stage!=='finished'){excluded++;return []}
  const p=local.get(code);return [{code,name:String(item.name||code),shortCode:String(item.shortCode||p?.shortCode||''),quantity:value,unit:String(item.unit||unspecified),series:p?.kind==='special'?unspecified:p?.series||unspecified,kind:p?.kind==='special'?'Özel ürün':p?.kind==='standard'?'Standart ürün':unspecified,sourcing:p?(p.procurementType==='purchased'?'Hazır alınan / ithal':'Kendi üretimimiz'):unspecified}];
 }).sort((a,b)=>b.quantity-a.quantity||a.code.localeCompare(b.code,'tr',{numeric:true}));
 return {quantityOnly:true as const,loaded:true,readAt:saved.readAt,rows,excluded,period:'Kayıt başlangıcından son Mikro okumasına kadar · Başlangıç tarihi kayıtlı değil',basis:'Geçmiş Mikro stok hareketleri · Satış miktarı eksi iade miktarı · Fatura detayı içermez',quantityNote:'Eski kopyada hareket birimi dönüşümleri bulunmuyor. Kart birimleri gösterilir; miktarlar ürünler arasında toplanmaz.'};
}
