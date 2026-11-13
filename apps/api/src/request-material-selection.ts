import {BadRequestException} from '@nestjs/common';
export type MaterialSelection={recipeId:string;option:number};
const id=(r:any)=>String(r.rec_Guid).replace(/[{}]/g,'').toLowerCase();
export function recipeOptions(recipes:any[]){return recipes.filter(r=>[1,2,3,4,5].some(n=>r['rec_alt_tukkod'+n])).map(r=>({recipeId:id(r),line:Number(r.rec_satirno)+1,options:[{option:0,code:r.rec_tuketim_kod,perUnit:Number(r.rec_tuketim_miktar)/Number(r.rec_anamiktar),unit:Number(r.rec_tuketim_birim)},...[1,2,3,4,5].filter(n=>r['rec_alt_tukkod'+n]).map(n=>({option:n,code:r['rec_alt_tukkod'+n],perUnit:Number(r['rec_alt_'+n+'_katsayi']),unit:Number(r['rec_alt_tukbirim'+n])}))]}));}
export function selectRecipeMaterials(recipes:any[],selections:MaterialSelection[]=[]){
 const options=recipeOptions(recipes),seen=new Set<string>();
 for(const s of selections){if(seen.has(s.recipeId)||!options.some(r=>r.recipeId===s.recipeId&&r.options.some(o=>o.option===s.option)))throw new BadRequestException('Hammadde seçimi reçeteyle eşleşmiyor; seçenekleri yenileyin.');seen.add(s.recipeId);}
 return recipes.map(r=>{
  const group=options.find(g=>g.recipeId===id(r));if(!group)return {...r};
  const choice=selections.find(s=>s.recipeId===group.recipeId),option=group.options.find(o=>o.option===choice?.option);
  if(!option)throw new BadRequestException('Reçete satırı '+group.line+': Ana veya alternatif hammaddeyi seçin.');
  if(!Number.isFinite(option.perUnit)||option.perUnit<=0||option.unit!==1)throw new BadRequestException(option.code+': Gramaj/miktar pozitif ve birim birinci stok birimi olmalı.');
  const result={...r,rec_tuketim_kod:option.code,rec_tuketim_miktar:option.perUnit*Number(r.rec_anamiktar),rec_tuketim_birim:option.unit};
  for(let n=1;n<=5;n++)result['rec_alt_tukkod'+n]='';
  return result;
 });
}
