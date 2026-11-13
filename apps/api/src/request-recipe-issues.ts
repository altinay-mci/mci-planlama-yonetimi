// Keep the SQL planner's supported recipe scope unchanged; report each rejected condition.
export function requestRecipeIssues(code:string,recipes:any[]):string[]{
 if(!recipes.length)return [code+': Asıl reçete bulunamadı.'];
 return recipes.flatMap(r=>{
  const reasons:string[]=[],at=code+' · Reçete satırı '+(Number(r.rec_satirno)+1)+' · '+r.rec_tuketim_kod+': ';
  if(r.rec_anamiktar<=0)reasons.push('Ana ürün miktarı sıfır veya negatif.');
  if(r.rec_tuketim_miktar<=0)reasons.push('Tüketim miktarı sıfır veya negatif.');
  if(r.rec_anabirim!==1||r.rec_tuketim_birim!==1)reasons.push('Birinci stok birimi dışında birim kullanılıyor (ürün: '+r.rec_anabirim+', tüketim: '+r.rec_tuketim_birim+'); birim dönüşümü doğrulanmalı.');
  for(const [field,label]of [['rec_anatipi','Ana ürün tipi'],['rec_cinsi','Reçete cinsi'],['rec_tuketim_tur','Tüketim türü'],['rec_uretim_tuketim','Üretim/tüketim türü'],['rec_PlanlamaTipi','Planlama tipi'],['rec_eklenme_sarti','Eklenme koşulu']] as const)
   if(r[field]!==0)reasons.push(label+' değeri '+r[field]+'; bu kuralın otomatik iş emrine aktarımı henüz desteklenmiyor.');
  if(r.rec_tanimkod)reasons.push('Reçete tanım kodu kullanılıyor: '+r.rec_tanimkod+'.');
  if(r.rec_fireyuzde!==0)reasons.push('Reçetede %'+r.rec_fireyuzde+' fire var; fire hesabının iş emrine aktarımı doğrulanmalı.');
  if(r.rec_miktar_fonksiyon_adi)reasons.push('Miktar hesaplama fonksiyonu kullanılıyor: '+r.rec_miktar_fonksiyon_adi+'.');
  const alternatives=[1,2,3,4,5].filter(n=>r['rec_alt_tukkod'+n]).map(n=>r['rec_alt_tukkod'+n]);
  if(alternatives.length)reasons.push('Alternatif hammadde tanımlı: '+alternatives.join(', ')+'. Hammadde seçimi ve tüketim miktarı doğrulanmadan planlanan iş emri oluşturulamaz.');
  return reasons.map(reason=>at+reason);
 });
}
