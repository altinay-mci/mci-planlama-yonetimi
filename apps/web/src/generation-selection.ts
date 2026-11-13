import type { DiameterPitch, SchemeConfig } from '@mci/core';

export function toggleMfPairs(current:DiameterPitch[],targets:DiameterPitch[],selected:boolean):DiameterPitch[]{
  const key=(pair:DiameterPitch)=>JSON.stringify([pair.diameter,pair.pitch]);
  const map=new Map(current.map(pair=>[key(pair),pair]));
  for(const pair of targets){if(selected)map.set(key(pair),pair);else map.delete(key(pair));}
  return [...map.values()];
}

export const isMultipleSelection=(key:string)=>['series','flute','coating','form','tolerance','pitch'].includes(key);

export function changeSelection(current:Record<string,string[]>,key:string,value:string,config:SchemeConfig):Record<string,string[]> {
  const previous=current[key]??[];
  const next=isMultipleSelection(key)?(previous.includes(value)?previous.filter(v=>v!==value):[...previous,value]):[value];
  const selections={...current,[key]:next};const rules=config.formCompatibility;
  if(rules&&key==='flute'){
    const valid=(selections.form??[]).filter(form=>next.some(flute=>rules[flute]?.includes(form)));
    selections.form=valid.length?valid:(next.length?(rules[next[0]]??[]).slice(0,1):[]);
  }
  if(rules&&key==='form'&&next.includes(value)&&!previous.includes(value)){
    const form=config.components.find(c=>c.key==='form')?.options?.find(o=>(o.id??o.code)===value);
    const gunPoint=config.components.find(c=>c.key==='flute')?.options?.find(o=>o.code==='6');
    if(form?.code==='2'&&gunPoint){
      const flute=gunPoint.id??gunPoint.code;
      if(rules[flute]?.includes(value)&&!selections.flute?.includes(flute))selections.flute=[...(selections.flute??[]),flute];
    }
  }
  return selections;
}
