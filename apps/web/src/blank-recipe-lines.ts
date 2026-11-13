import {gramsInputToKg} from './recipe-weight.ts';
export type BlankLineDraft={uiId:string;rawId:string;grams:string;alternativeGroup:number;preferred:boolean};
export function normalizeDefaults(lines:BlankLineDraft[]):BlankLineDraft[]{
 const defaults=new Map<number,string>();for(const l of lines)if(l.alternativeGroup>0&&l.preferred&&!defaults.has(l.alternativeGroup))defaults.set(l.alternativeGroup,l.uiId);
 for(const l of lines)if(l.alternativeGroup>0&&!defaults.has(l.alternativeGroup))defaults.set(l.alternativeGroup,l.uiId);
 return lines.map(l=>({...l,preferred:l.alternativeGroup>0&&defaults.get(l.alternativeGroup)===l.uiId}));
}
export function changeAlternativeGroup(lines:BlankLineDraft[],id:string,group:number):BlankLineDraft[]{return normalizeDefaults(lines.map(l=>l.uiId===id?{...l,alternativeGroup:group,preferred:false}:l));}
export function selectDefault(lines:BlankLineDraft[],id:string):BlankLineDraft[]{const target=lines.find(l=>l.uiId===id)!;return lines.map(l=>l.alternativeGroup===target.alternativeGroup?{...l,preferred:l.uiId===id}:l);}
export function recipeLinePayload(lines:BlankLineDraft[]){return lines.map(l=>({rawId:l.rawId,kg:gramsInputToKg(l.grams),alternativeGroup:l.alternativeGroup,preferred:l.preferred}));}
export function validBlankRecipe(lines:BlankLineDraft[]):boolean{const seen=new Set<string>(),groups=new Map<number,number>();if(!lines.length||lines.length>50)return false;for(const line of lines){const key=line.alternativeGroup+'|'+line.rawId.toLowerCase();if(!Number.isInteger(line.alternativeGroup)||line.alternativeGroup<0||line.alternativeGroup>20||line.alternativeGroup===0&&line.preferred||!line.rawId||gramsInputToKg(line.grams)===null||seen.has(key))return false;seen.add(key);if(line.alternativeGroup>0)groups.set(line.alternativeGroup,(groups.get(line.alternativeGroup)??0)+(line.preferred?1:0));}return [...groups.values()].every(n=>n===1);}
export function effectiveGrams(lines:BlankLineDraft[]):number{return lines.filter(l=>l.alternativeGroup===0||l.preferred).reduce((sum,l)=>sum+(gramsInputToKg(l.grams)??0)*1000,0);}
