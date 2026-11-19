import {accents,validAccent,type Accent} from './appearance-palette.ts';
export const themes=[{id:'light',label:'Açık',description:'Açık görünüm'}] as const;
export type Theme=typeof themes[number]['id'];
export function validTheme(_value:string|null):Theme{return 'light';}
export function validTextSize(value:string|null):'normal'|'large'{return value==='normal'?'normal':'large';}
function read(key:string){try{return localStorage.getItem(key)}catch{return null}}
export function applyAppearance(_theme:Theme,size:'normal'|'large',accent:Accent=validAccent(read('mci-accent'))){
 const theme:Theme='light';const selected=accents.find(a=>a.id===validAccent(accent))!;
 document.documentElement.dataset.accent=selected.id;for(const [key,value] of Object.entries({color:selected.color,soft:selected.soft,hover:selected.hover}))document.documentElement.style.setProperty('--mci-accent-'+key,value);
 try{localStorage.setItem('mci-accent',selected.id)}catch{}
 document.documentElement.dataset.theme=theme;document.documentElement.dataset.textSize=size;
 document.documentElement.style.colorScheme=theme==='light'?'light':'dark';
 const meta=document.querySelector('meta[name="theme-color"]');meta?.setAttribute('content','#f3f5f9');
 try{localStorage.setItem('mci-theme',theme);localStorage.setItem('mci-text-size',size)}catch{}
}
export function initializeAppearance(){const theme=validTheme(read('mci-theme')),size=validTextSize(read('mci-text-size'));const accent=validAccent(read('mci-accent'));applyAppearance(theme,size,accent);return {theme,size,accent};}
