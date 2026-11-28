import type {SchemeConfig} from './index';
export function formCompatibility(config:SchemeConfig):Record<string,string[]>|undefined {
  // Hand taps use every defined form independently of the flute selection.
  if(config.components.find(c=>c.key==='mainGroup')?.fixed==='182')return undefined;
  if(config.formCompatibility)return config.formCompatibility;
  const flutes=config.components.find(c=>c.key==='flute')?.options,forms=config.components.find(c=>c.key==='form')?.options;
  if(!flutes?.length||!forms?.length)return undefined;
  const defaults:Record<string,string[]>={'4':['3','5'],'5':['3','5'],'6':['2'],'7':['3'],'8':['3']};
  return Object.fromEntries(flutes.map(f=>[f.id??f.code,forms.filter(o=>(defaults[f.code]??[]).includes(o.code)).map(o=>o.id??o.code)]));
}
