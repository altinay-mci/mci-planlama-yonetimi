import type {SchemeConfig} from './index.js';
export const tapGroups=[
 {code:'180',label:'Makine kılavuzu',en:'Machine Taps'},
 {code:'182',label:'El kılavuzu seti',en:'Hand Tap Set'},
 {code:'183',label:'Helicoil kılavuz',en:'Helicoil Machine Taps'},
 {code:'184',label:'Uzun sap kılavuz (Long Shank)',en:'Long Shank Machine Taps'}
] as const;
export function tapGroupCode(config:SchemeConfig){return config.components.find(c=>c.key==='mainGroup')?.fixed??'180'}
