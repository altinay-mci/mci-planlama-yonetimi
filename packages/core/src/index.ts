import {formCompatibility} from './form-compatibility';
import {catalogTapNames} from './catalog-additions.js';
export {tapGroups,tapGroupCode} from './tap-groups.js';
export {catalogTapNames,addStiCatalogOptions} from './catalog-additions.js';
import { createHash } from 'node:crypto';
export {blankStockPlan} from './blank-stock-plan.js';
import initialSchemes from './schemes.json';
export {deriveSemiFinishedCode,deriveBlankCode,defaultProductionRules,type BlankCodeInput,type BlankCodeRules,type SemiCodeRules} from './production-codes.js';

export type ProcurementType = 'manufactured' | 'purchased';
export type ProductKind = 'standard' | 'special';
export type Role = 'planlama' | 'arge';
export interface CodeOption { id?: string; code: string; label: string; en?: string; tapTypeTr?:string; tapTypeEn?:string }
export interface Component { key: string; label: string; width: number; fixed?: string; options?: CodeOption[]; variable?: boolean; derived?: 'diameterPitch' }
export interface Diameter { key: string; label: string; code: string; order: string; pitchCode?: string }
export interface SchemeConfig {
  name: string; threadSystem: string; components: Component[]; diameters: Diameter[];
  articleFields: string[]; nameTemplateTr: string; nameTemplateEn: string;
  fineMetric?: boolean; pitchOrderCodes?: Record<string, string>;
  formCompatibility?: Record<string, string[]>;
  sourceOnly?: boolean;
}
export interface Scheme { id: string; groupId: string; version: number; name: string; active: boolean; config: SchemeConfig; createdAt: string }
export interface DiameterPitch {diameter:string;pitch:string}
export interface GenerationGroup { schemeId: string; kind: ProductKind; procurementType?:ProcurementType; selections: Record<string, string[]>; diameters: string[]; cooling: string; direction: string; customerName?:string;diameterPitches?:DiameterPitch[] }
export interface GenerationRequest { requestId: string; groups: GenerationGroup[] }
export interface Candidate {
  schemeId: string; kind: ProductKind; features: Record<string, string>; technicalKey: string;
  baseCode: string; cooling: string; articleCode: string | null; diameterCode: string | null;
  nameTr: string; nameEn: string; size: string; blank: string; coating: string; familyLabel: string;
  procurementType?:ProcurementType;
  customerName?:string;
  existingId?: string; existingCode?: string; error?: string; code?: string; shortCode?: string | null; orderCode?: string | null;
}
export const technicalFields = [
  { key: 'L1', label: 'Tam Uzunluk (L1)' }, { key: 'L2', label: 'Diş Boyu (L2)' },
  { key: 'L3', label: 'Kullanılabilir Uzunluk (L3)' }, { key: 'P', label: 'Diş Adımı (P)' },
  { key: 'DK', label: 'Ön Delik Çapı (DK)' }, { key: 'D2', label: 'Şaft Çapı (D2)' },
  { key: 'SW', label: 'Kare Genişliği (SW)' },
] as const;
// D1 eski kayıtların okunması için tipte kalır; aktif ölçü listesi ve API girişinde yer almaz.
export type Technical = Partial<Record<(typeof technicalFields)[number]['key'] | 'D1', number | null>>;
export interface Product {
  id: string; kind: ProductKind; code: string; baseCode: string; articleCode: string | null; shortCode: string | null;
  orderCode: string | null; diameterCode: string | null; nameTr: string; nameEn: string;
  schemeId: string; schemeName: string; schemeVersion: number; features: Record<string, string>;
  technical: Technical; active: boolean; revision: number; createdAt: string; updatedAt: string;
  missing: string[]; size: string; blank: string; coating: string; cooling: string; familyLabel: string;
  procurementType?:ProcurementType;
  customerName?:string;
  customerGroupCode?:string;
  manufacturerCode?:string;
  stockCard?:{unit1Name:string;mainGroupCode:string;mainGroupName:string;sendToWeb:boolean};
  source?: {kind:'pdm';hash:string;sheet:string;row:number;values:(string|null)[];formulas:Record<string,string>;featuresEdited:boolean;notes:string[]};
  productionNeedsReview?:boolean;
  mikroImport?:{database:string;sourceHash:string;preserveSourceFields:boolean;featuresEdited?:boolean;lockedCoding:boolean;notes:string[];userFields?:Record<string,unknown>};
}
export const coolingOptions = [
  { code: 'EXTERNAL', label: 'Dıştan', en: 'External' },
  { code: 'ICA', label: 'İçten Su Vermeli · ICA', en: 'INTERNAL COOLANT AXIAL' },
  { code: 'ICAR', label: 'İçten Su Vermeli · ICAR', en: 'INTERNAL COOLANT AXIAL RADIAL' },
  { code: 'ICR', label: 'İçten Su Vermeli · ICR', en: 'INTERNAL COOLANT RADIAL' },
];
export const seeds = initialSchemes as SchemeConfig[];

export function validateConfig(config: SchemeConfig): void {
  if (!config || typeof config !== 'object' || !config.name?.trim() || !config.threadSystem?.trim()) throw new Error('Algoritma adı ve diş sistemi gerekli.');
  if (!Array.isArray(config.components) || config.components.length < 1 || config.components.length > 20) throw new Error('1–20 kod bileşeni tanımlayın.');
  if (!Array.isArray(config.diameters) || !config.diameters.length || config.diameters.length > 1000) throw new Error('Çap eşlemeleri gerekli (en fazla 1000).');
  if (new Set(config.components.map(c => c.key)).size !== config.components.length) throw new Error('Bileşen anahtarları tekrar edemez.');
  if (!config.components.some(c => c.key === 'diameter')) throw new Error('Çap kodu bileşeni gerekli.');
  for (const c of config.components) {
    if (!/^[a-z][a-zA-Z0-9_]{0,31}$/.test(c.key) || ['__proto__', 'prototype', 'constructor'].includes(c.key)) throw new Error('Geçersiz bileşen anahtarı.');
    if (!Number.isInteger(c.width) || c.width < 1 || c.width > 30 || !c.label?.trim()) throw new Error('Bileşen uzunluğu 1–30 olmalı.');
    if (c.key === 'diameter' || c.derived === 'diameterPitch') continue;
    if (c.fixed !== undefined) {
      if (typeof c.fixed !== 'string' || c.fixed.length !== c.width || !/^[A-Za-z0-9.,]+$/.test(c.fixed)) throw new Error(`${c.label}: sabit değer uzunluğu/biçimi hatalı.`);
    } else {
      if (!Array.isArray(c.options) || !c.options.length || c.options.length > 300) throw new Error(`${c.label}: seçenekleri tanımlayın.`);
      if (new Set(c.options.map(o => o.id ?? o.code)).size !== c.options.length) throw new Error(`${c.label}: seçenek kimlikleri tekil olmalı.`);
      for (const o of c.options) {
        if (typeof o.code !== 'string' || !/^[A-Za-z0-9.,]+$/.test(o.code) || (!c.variable && o.code.length !== c.width) || !o.label?.trim() || o.label.length > 200) throw new Error(`${c.label}: seçenek kodu veya açıklaması hatalı.`);
        if(o.tapTypeTr!==undefined||o.tapTypeEn!==undefined)if(c.key!=='series'||[o.tapTypeTr,o.tapTypeEn].some(v=>typeof v!=='string'||!v.trim()||v.length>100))throw new Error('Katalog serisinin Türkçe ve İngilizce ürün türü birlikte tanımlanmalı (en fazla 100 karakter).');
      }
    }
  }
  if (new Set(config.diameters.map(d => d.key)).size !== config.diameters.length) throw new Error('Çap anahtarları tekrar edemez.');
  if (config.formCompatibility !== undefined) {
    const flutes=config.components.find(c=>c.key==='flute')?.options;
    const forms=config.components.find(c=>c.key==='form')?.options;
    const rules=config.formCompatibility;
    if (!flutes?.length || !forms?.length || !rules || typeof rules!=='object' || Array.isArray(rules)) throw new Error('Form uyumluluğu için kanal ve form seçenekleri gerekli.');
    const fluteIds=new Set(flutes.map(o=>o.id??o.code));const formIds=new Set(forms.map(o=>o.id??o.code));
    if(Object.keys(rules).some(id=>!fluteIds.has(id)))throw new Error('Form uyumluluğunda bilinmeyen kanal var.');
    for(const id of fluteIds)if(!Object.hasOwn(rules,id)||!Array.isArray(rules[id])||!rules[id].length||rules[id].some(form=>!formIds.has(form)))throw new Error('Her kanal için geçerli en az bir form eşleyin.');
  }
  for (const d of config.diameters) if (!d.key || !d.label || !/^[A-Za-z0-9.,]+$/.test(d.code) || !d.order) throw new Error('Çap/üretim/çap gösterimi eşlemesi eksik.');
  if (!Array.isArray(config.articleFields) || !config.articleFields.length || config.articleFields.some(k => !config.components.some(c => c.key === k))) throw new Error('Aile kodu bileşenlerini kontrol edin.');
  if (typeof config.nameTemplateTr !== 'string' || typeof config.nameTemplateEn !== 'string' || config.nameTemplateTr.length > 2000 || config.nameTemplateEn.length > 2000) throw new Error('İki dilde ad şablonu gerekli.');
  const allowed = new Set(['tapType','tapTypeEn','material','size','toleranceName','hole','holeEn','directionName','directionNameEn','coatingBlock','coolingBlock','coolingBlockEn', ...config.components.flatMap(c => [c.key, `${c.key}En`])]);
  for (const template of [config.nameTemplateTr,config.nameTemplateEn]) {
    if (!template.trim()) throw new Error('Ad şablonu boş olamaz.');
    for (const match of template.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)) if (!allowed.has(match[1])) throw new Error(`Ad şablonunda bilinmeyen alan: ${match[1]}`);
  }
}

export function specialLength(value:string):string {
  const raw=value.trim().replace(',','.');
  if(!/^\d{1,6}(?:\.\d{1,3})?$/.test(raw)||Number(raw)<=0||Number(raw)>100000)throw new Error('Özel boy 0’dan büyük, en fazla 100000 mm olmalı (en fazla 3 ondalık hane).');
  return String(Number(raw));
}
export function suffix(baseCode: string, cooling: string, direction:string='RIGHT',customLength?:string): string {
  if (!coolingOptions.some(o => o.code === cooling)) throw new Error('Geçersiz soğutma seçimi.');
  if(!['RIGHT','LEFT'].includes(direction))throw new Error('Geçersiz kesme yönü.');
  const code=baseCode + (cooling === 'EXTERNAL' ? '' : `-${cooling}`)+(direction==='LEFT'?'-L':'')+(customLength!==undefined?`-OAL${specialLength(customLength)}`:'');
  if(customLength!==undefined&&baseCode&&code.length>25)throw new Error('Özel boy ve soğutma ekleriyle ürün kodu Mikro’nun 25 karakter sınırını aşıyor.');
  return code;
}
function name(template: string, variables: Record<string, string>,noDin=false): string {
  const text=template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (_, key: string) => {
    if (!Object.hasOwn(variables, key)) throw new Error(`Ad şablonunda bilinmeyen alan: ${key}`);
    return variables[key];
  }).trim();
  return noDin?text.replace(/(?:\s+\/\s*){2,}/g,' / ').replace(/^\/\s*|\s*\/$/g,'').trim():text;
}
export function resolveCandidate(scheme: Scheme, kind: ProductKind, selected: Record<string, string>): Candidate {
  const config = scheme.config;
  validateConfig(config);
  if(!isFormCompatible(config,selected))throw new Error('Seçilen form bu kanal / kılavuz tipiyle kullanılamaz.');
  const diameter = config.diameters.find(d => d.key === selected.diameter);
  if (!diameter) throw new Error('Çap bu algoritmada tanımlı değil.');
  const cooling = selected.cooling ?? 'EXTERNAL';
  suffix('', cooling);
  const direction = selected.direction ?? 'RIGHT';
  if (!['RIGHT', 'LEFT'].includes(direction)) throw new Error('Geçersiz kesme yönü.');
  const codes: Record<string, string> = Object.create(null);
  const vars: Record<string, string> = Object.create(null);
  const semantic: Record<string, string> = Object.create(null);
  const canonicalFeatures: Record<string, string> = { diameter: diameter.key, cooling, direction };
  // Legacy saved products may still carry series; new generation requires an explicit material.
  const specialMaterial = selected.material ?? (['5','6'].includes(selected.series) ? 'HSS-E-PM' : selected.series ? 'HSS-E' : '');
  const customLength=kind==='special'&&selected.customLength!==undefined?specialLength(selected.customLength):undefined;
  if(customLength!==undefined)suffix('10000',cooling,direction,customLength);
  if(customLength!==undefined){canonicalFeatures.customLength=customLength;semantic.customLength=customLength;}
  if(kind==='special'){
    if(!['HSS-E','HSS-E-PM'].includes(specialMaterial))throw new Error('Özel ürün için HSS-E veya HSS-E-PM malzemesini seçin.');
    canonicalFeatures.material=specialMaterial;semantic.material=specialMaterial;
  }
  for (const c of config.components) {
    if(kind==='standard'&&c.key==='blank'&&selected.blank==='0'){codes.blank='0'.repeat(c.width);vars.blank='';vars.blankEn='';canonicalFeatures.blank='0';semantic.blank='0';continue;}
    if(customLength!==undefined&&c.key==='blank'){codes.blank='0'.repeat(c.width);vars.blank=`Boy ${customLength.replace('.',',')} mm`;vars.blankEn=`OAL ${customLength} mm`;continue;}
    if(kind==='special'&&c.key==='series'){codes.series='0'.repeat(c.width);vars.series='';vars.seriesEn='';continue;}
    if (c.key === 'diameter') { codes[c.key] = diameter.code; vars.diameter = diameter.label; vars.diameterEn = diameter.label; continue; }
    if (c.derived === 'diameterPitch') { if (!diameter.pitchCode) throw new Error('Seçilen çapın hatve kodu tanımlı değil.'); codes[c.key] = diameter.pitchCode; continue; }
    if (c.fixed !== undefined) { codes[c.key] = c.fixed; vars[c.key] = c.fixed; vars[`${c.key}En`] = c.fixed; if (c.key !== 'mainGroup') semantic[c.key] = c.fixed; else if(['182','183','184'].includes(c.fixed)){semantic.tapGroup=c.fixed;canonicalFeatures.tapGroup=c.fixed;} continue; }
    const option = c.options?.find(o => (o.id ?? o.code) === selected[c.key]);
    if (!option) throw new Error(`${c.label} seçilmedi veya geçersiz.`);
    codes[c.key] = option.code; vars[c.key] = option.label; vars[`${c.key}En`] = option.en ?? option.label;
    semantic[c.key] = option.id ?? option.code; canonicalFeatures[c.key] = option.id ?? option.code;
  }
  let size = diameter.label;
  let order = diameter.order;
  if (config.fineMetric) {
    const pitchOption = config.components.find(c => c.key === 'pitch')?.options?.find(o => (o.id ?? o.code) === selected.pitch);
    if (!pitchOption) throw new Error('İnce diş için hatve seçin.');
    const pitch = pitchOption.label.replace(/\s*mm$/i, '').replace(',', '.');
    size = `${diameter.label}x${Number(pitch).toFixed(2)}`;
    const orderCode = config.pitchOrderCodes?.[pitchOption.code];
    if (!orderCode) throw new Error('Bu hatve için sipariş çap kodu eşlemesi tanımlı değil.');
    order = `${Number(diameter.order)}.${orderCode}`;
  }
  const flute = codes.flute;
  const series = codes.series;
  const isFormer = ['7', '8'].includes(flute);
  const catalogNames=catalogTapNames(config,kind,canonicalFeatures);
  const tapType = catalogNames?.tr??(flute === '8' ? 'Yağ Kanallı Ovalama Kılavuz' : isFormer ? 'Ovalama Kılavuz' : 'Makine Kılavuzu');
  const tapTypeEn = catalogNames?.en??(flute === '8' ? 'Fluteless Taps with Oil Groove' : isFormer ? 'Fluteless Taps' : 'Machine Taps');
  const hole = flute === '4' ? 'Kör Delik' : flute === '6' ? 'Açık Delik' : 'Açık-Kör Delik';
  const holeEn = flute === '4' ? 'Blind' : flute === '6' ? 'Through' : 'Through-blind';
  const tolerance = vars.tolerance ?? '';
  const tolName = isFormer ? ({ '14': 'ISO 1X (4HX)', '15': 'ISO 2X (6HX)', '16': 'ISO 3X (6GX)' }[codes.tolerance] ?? tolerance) : tolerance;
  const material = kind==='standard'&&codes.mainGroup==='182'?'HSS':kind==='special'?specialMaterial:['5', '6'].includes(series) ? 'HSS-E-PM' : 'HSS-E';
  const coatingName = codes.coating === '0' ? '' : (vars.coating ?? '');
  const nameSize = ['UNF','UNC'].includes(config.threadSystem) ? `${size} ${config.threadSystem}` : config.threadSystem === 'UNJF' ? `UNJF ${size}` : size;
  Object.assign(vars, {
    tapType, tapTypeEn, hole, holeEn, material, size: nameSize, toleranceName: tolName,
    directionName: direction === 'LEFT' ? 'Sol Diş' : 'Sağ Diş', directionNameEn: direction === 'LEFT' ? 'Left-Hand' : 'Right-Hand',
    coatingBlock: coatingName ? `${coatingName} / ` : ['M','MF'].includes(config.threadSystem) ? ' ' : '',
    coolingBlock: cooling === 'EXTERNAL' ? '' : 'İçten Su Vermeli / ',
    coolingBlockEn: cooling === 'EXTERNAL' ? '' : `${coolingOptions.find(o => o.code === cooling)!.en} / `,
  });
  const familyCode = config.articleFields.map(k => codes[k]).join('');
  const baseCode = config.components.map(c => codes[c.key]).join('');
  if (baseCode.length > 70 || !/^[A-Za-z0-9.,]+$/.test(baseCode)) throw new Error('Üretim ana kodu biçimi geçersiz veya çok uzun.');
  const technicalKey = createHash('sha256').update(JSON.stringify({ kind, threadSystem: config.threadSystem, features: Object.entries({ ...semantic, diameter: diameter.key, cooling, direction }).sort(([a], [b]) => a.localeCompare(b)) })).digest('hex');
  return {
    schemeId: scheme.id, kind, features: canonicalFeatures, technicalKey, baseCode: kind === 'standard' ? baseCode : '', cooling,
    articleCode: kind === 'standard' ? familyCode : null, diameterCode: kind === 'standard' ? order : null,
    nameTr: name(config.nameTemplateTr, vars,kind==='standard'&&selected.blank==='0'), nameEn: name(config.nameTemplateEn, customLength===undefined?vars:{...vars,blank:vars.blankEn},kind==='standard'&&selected.blank==='0'), size,
    blank: vars.blank ?? '', coating: codes.coating === '0' ? 'Kaplamasız' : (vars.coating ?? ''), familyLabel: kind==='special'?'':vars.series ?? config.name,
  };
}

export {formCompatibility} from './form-compatibility';
export function isFormCompatible(config: SchemeConfig, selected: Record<string,string>): boolean {
  const rules=formCompatibility(config);
  if(!rules || selected.flute===undefined || selected.form===undefined)return true;
  return Object.hasOwn(rules,selected.flute) && rules[selected.flute].includes(selected.form);
}
export function expandGroups(groups: GenerationGroup[], schemes: Scheme[]): Candidate[] {
  if (!Array.isArray(groups) || !groups.length || groups.length > 20) throw new Error('1–20 aile grubu seçin.');
  const out: Candidate[] = [];
  const keys = new Set<string>();
  for (const group of groups) {
    if (!['standard', 'special'].includes(group.kind)) throw new Error('Ürün türü geçersiz.');
    if(group.procurementType!==undefined&&!['manufactured','purchased'].includes(group.procurementType))throw new Error('Tedarik şekli geçersiz.');
    const customerName=typeof group.customerName==='string'?group.customerName.trim():'';
    if(group.kind==='special'&&(!customerName||customerName.length>200))throw new Error('Özel ürün için müşteri adı gerekli (en fazla 200 karakter).');
    const scheme = schemes.find(s => s.id.toLowerCase() === group.schemeId.toLowerCase() && s.active);
    if (!scheme) throw new Error('Seçilen algoritma etkin değil.');
    const pairs=group.diameterPitches;
    if(pairs!==undefined){
      if(!scheme.config.fineMetric)throw new Error('Çap–hatve eşleşmesi yalnız MF algoritmasında kullanılabilir.');
      if(!Array.isArray(pairs)||!pairs.length||pairs.length>1000||pairs.some(p=>!p||typeof p.diameter!=='string'||typeof p.pitch!=='string'))throw new Error('En az bir geçerli çap–hatve eşleşmesi seçin.');
      if(new Set(pairs.map(p=>JSON.stringify([p.diameter,p.pitch]))).size!==pairs.length)throw new Error('Aynı çap–hatve eşleşmesi iki kez seçilemez.');
    }
    const materials=group.selections.material;
    if(group.kind==='special'&&(!Array.isArray(materials)||materials.length!==1||!['HSS-E','HSS-E-PM'].includes(materials[0])))throw new Error('Özel ürün için HSS-E veya HSS-E-PM malzemesini seçin.');
    const usesCustomLength=group.kind==='special'&&group.selections.customLength!==undefined;
    const common={cooling:group.cooling,direction:group.direction,...(group.kind==='special'?{material:materials[0],...(usesCustomLength?{customLength:specialLength(group.selections.customLength?.length===1?group.selections.customLength[0]:'')}:{})}:{})};
    let combinations: Record<string, string>[] = pairs?pairs.map(p=>({...common,diameter:p.diameter,pitch:p.pitch})):[common];
    for (const c of scheme.config.components.filter(c => c.fixed === undefined && !c.derived)) {
      if(group.kind==='special'&&c.key==='series')continue;
      if(usesCustomLength&&c.key==='blank')continue;
      if(pairs&&(c.key==='diameter'||c.key==='pitch'))continue;
      const values = c.key === 'diameter' ? group.diameters : group.selections[c.key];
      if (!Array.isArray(values) || !values.length || values.length > 1000 || values.some(v => typeof v !== 'string')) throw new Error(`${c.label} için en az bir seçim yapın.`);
      const distinct = [...new Set(values)];
      if (combinations.length * distinct.length + out.length > 2000) throw new Error('Tek işlemde en fazla 2000 ürün önizlenebilir; seçimi daraltın.');
      combinations = combinations.flatMap(previous => distinct.map(value => ({ ...previous, [c.key]: value }))).filter(selection=>isFormCompatible(scheme.config,selection));
    }
    if(!combinations.length)throw new Error('Seçtiğiniz kanal ve formlar arasında uyumlu kombinasyon yok. Form–kanal eşleşmelerini kontrol edin.');
    for (const selection of combinations) {
      const candidate = resolveCandidate(scheme, group.kind, selection);
      candidate.procurementType=group.procurementType??'manufactured';
      if(group.kind==='special')candidate.customerName=customerName;
      if (keys.has(candidate.technicalKey)) throw new Error('Aynı ürün, seçtiğiniz gruplarda birden fazla kez bulunuyor.');
      keys.add(candidate.technicalKey); out.push(candidate);
    }
  }
  return out;
}
export function missingTechnical(technical: Technical): string[] {
  return technicalFields.filter(f => technical[f.key] === undefined || technical[f.key] === null).map(f => f.label);
}
export {stockGrouping,mainGroupBySeries} from './stock-grouping.js';
export * from './requirements.js';
export * from './production-request-need.js';

export * from './order-view-preferences.js';

export * from './production-reference-fields.js';

export * from './sales-view-preferences.js';

export {resolveOperationLocation,type OperationLocationDetail} from './operation-location.js';
