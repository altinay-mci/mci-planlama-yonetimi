export function requestRouteIssues(code:string,routes:any[]):string[]{
 if(!routes.length)return [code+': Üretim rotası bulunamadı.'];
 return routes.flatMap((r,n)=>{
  const issues:string[]=[];
  if(r.URt_cinsi!==0)issues.push('Rota cinsi '+r.URt_cinsi+'; otomatik aktarım yalnız asıl rotayı destekliyor.');
  if(r.URt_SabitHazirlikSuresi<0||r.URt_DegiskenOperasyonSuresi<0)issues.push('Hazırlık veya işlem süresi negatif.');
  if(r.URt_SabitOperasyonSuresi!==0)issues.push('Sabit operasyon süresi '+r.URt_SabitOperasyonSuresi+' saniye; parti/sabit süre hesabı henüz doğrulanmadı.');
  if(r.URt_DegiskenOperasyonSuresi>0&&r.URt_UretimMiktari!==1)issues.push('İşlem süresinin üretim miktarı '+r.URt_UretimMiktari+'; adet başına süre dönüşümü doğrulanmalı.');
  if(r.URt_OperasyonSureCarpani!==1)issues.push('Süre çarpanı '+r.URt_OperasyonSureCarpani+'; otomatik aktarımda bu değer henüz desteklenmiyor.');
  // Mikro's native plans retain the ordinary duration for 0 (no extra repeat) and 1.
  // A matching native plan is still required by RequestJobSqlService before any write.
  if(![0,1].includes(r.URt_OperasyonTekrarSayisi))issues.push('Operasyon tekrar sayısı '+r.URt_OperasyonTekrarSayisi+'; otomatik aktarım yalnız 0 ve 1 için doğrulanmış durumda.');
  if(r.URt_BagliRotaID!==(routes[n+1]?.URt_ID??0))issues.push('Sonraki aşama bağlantısı '+r.URt_BagliRotaID+'; sıralı rota bağlantısıyla eşleşmiyor.');
  return issues.map(i=>code+' · Aşama '+r.URt_ID+' · '+r.URt_OpKod+': '+i);
 });
}
