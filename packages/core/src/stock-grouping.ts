import type {SchemeConfig} from './index.js';
// Confirmed against the company's Mikro test stock cards. Other series need an explicit rule.
export const mainGroupBySeries:Record<string,string>={'6':'01.01','7':'01.02'};
export function stockGrouping(config:SchemeConfig,features:Record<string,string>,kind:string,shortCode:string|null|undefined){
 const series=config.components.find(c=>c.key==='series');const value=series?.fixed??series?.options?.find(o=>(o.id??o.code)===features.series)?.code;
 return {customerGroupCode:kind==='standard'?shortCode??'':'',mainGroupCode:mainGroupBySeries[value??'']??null};
}
