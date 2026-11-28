export interface BlankCodeInput {
  flute:string;
  material:'HSS'|'PM';
  diameter:string;
  din:string;
  noDin?:boolean;
  threadSystem?:string;
}
export interface BlankCodeRules {prefixByFlute:Record<string,string>;dinSuffixes?:string[];suffixStyle?:'legacy'|'din-code';diameterPrefixes?:Record<string,string>}
export interface SemiCodeRules {removedPrefix:string;coatingValue:string;splitAfter:number;separator:string}
export const defaultProductionRules={semi:{removedPrefix:'180',coatingValue:'0',splitAfter:4,separator:'-'},blank:{prefixByFlute:{'4':'HL','5':'ST','6':'ST','7':'ST','8':'ST'},dinSuffixes:['DIN371','DIN374','DIN376','DIN5156','DIN8140'],suffixStyle:'din-code' as const,diameterPrefixes:{M:'M',MF:'MF',UNC:'UNC',UNF:'UNF',BSP:'G',UNJF:'UNJF'}}};

/** Confirmed: remove 180; coating becomes 0; separator after the first four digits. */
export function deriveSemiFinishedCode(finishedCode:string,rules:SemiCodeRules=defaultProductionRules.semi):string{
  if(!/^[0-9]{3}$/.test(rules.removedPrefix)||!/^[0-9]$/.test(rules.coatingValue)||!Number.isInteger(rules.splitAfter)||rules.splitAfter<1||rules.splitAfter>10||!/^[-_.]$/.test(rules.separator))throw new Error('Yarı mamul kod kuralı geçersiz.');
  const match=/^([0-9]{13}[0-9.,]{2,10})((?:-(?:ICA|ICAR|ICR))?(?:-L)?)$/.exec(finishedCode.trim());
  if(!match)throw new Error('Yarı mamul kuralı için teknik mamul kodu gerekli.');
  if(!match[1].startsWith(rules.removedPrefix)&&!(rules.removedPrefix==='180'&&['182','183','184'].includes(match[1].slice(0,3))))throw new Error('Mamul öneki yarı mamul kuralıyla eşleşmiyor.');
  const body=match[1].slice(3);
  const uncoated=body.slice(0,3)+rules.coatingValue+body.slice(4);
  return uncoated.slice(0,rules.splitAfter)+rules.separator+uncoated.slice(rules.splitAfter)+match[2];
}

export function deriveBlankCode(input:BlankCodeInput,rules:BlankCodeRules):string{
  const prefix=Object.hasOwn(rules.prefixByFlute,input.flute)?rules.prefixByFlute[input.flute]:undefined;
  if(!prefix||!/^[A-Z]{2,5}$/.test(prefix))throw new Error('Bu kılavuz tipi için Blank öneki henüz tanımlı değil.');
  if(!['HSS','PM'].includes(input.material))throw new Error('Blank malzemesi HSS veya PM olmalı.');
  const raw=input.diameter.trim();
  const din=input.din.toUpperCase().replace(/\s+/g,'');
  if(!/^DIN[0-9]+$/.test(din)&&!(input.noDin===true&&din===''))throw new Error('Blank DIN normu tanımlı değil.');
  if(rules.suffixStyle!=='din-code'){
    if(!/^M[0-9]+(?:[.,][0-9]+)?$/.test(raw))throw new Error('Bu ölçü için Blank çap gösterimi henüz tanımlı değil.');
    return `${prefix}-BL-${input.material}-${raw}${!din?'-ND':(rules.dinSuffixes??['DIN376']).includes(din)?' '+din:''}`;
  }
  if(din&&!(rules.dinSuffixes??[]).includes(din))throw new Error('Bu DIN normu Blank kuralında etkin değil.');
  const system=(input.threadSystem??'M').toUpperCase();
  const sizePrefix=rules.diameterPrefixes?.[system];if(!sizePrefix||!/^[A-Z]{1,8}$/.test(sizePrefix))throw new Error('Bu diş tipi için Blank ölçü öneki tanımlı değil.');
  let size=raw.toUpperCase().replace(/\s+/g,'');
  const knownPrefix=system==='BSP'?'G':system==='MF'?(size.startsWith('MF')?'MF':'M'):system;
  if(size.startsWith(knownPrefix))size=size.slice(knownPrefix.length);
  if(!/^\d+(?:[.,]\d+)?(?:\/\d+)?(?:-\d+(?:[.,]\d+)?)?$/.test(size))throw new Error('Blank ölçüsü için geçerli çap/diş gösterimi gerekli.');
  if(['M','MF'].includes(system)&&!/^\d+(?:[.,]\d+)?$/.test(size))throw new Error('Metrik Blank çapı geçersiz.');
  const code=`${prefix}-BL-${input.material}-${sizePrefix}${size}${din?'-D'+din.slice(3):'-ND'}`;
  if(code.length>25)throw new Error('Blank kodu Mikro’nun 25 karakter sınırını aşıyor; ölçü kısaltması tanımlanmalı.');
  return code;
}
