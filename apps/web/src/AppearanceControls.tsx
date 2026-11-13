import './appearance-palette.css';
import {accents,type Accent} from './appearance-palette';
import {useState} from 'react';
import {Type,Palette} from 'lucide-react';
import {applyAppearance,initializeAppearance,type Theme} from './appearance';
export default function AppearanceControls(){
 const [settings,setSettings]=useState(initializeAppearance);
 function update(theme:Theme,size:'normal'|'large',accent:Accent=settings.accent){applyAppearance(theme,size,accent);setSettings({theme,size,accent})}
 return <div className="appearance-controls"><label title="Vurgu rengini değiştir; açık arka plan korunur"><Palette size={17}/><select aria-label="Vurgu rengi" value={settings.accent} onChange={e=>update(settings.theme,settings.size,e.target.value as Accent)}>{accents.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label><label title="Yazı boyutunu değiştir"><Type size={17}/><select aria-label="Yazı boyutu" value={settings.size} onChange={e=>update(settings.theme,e.target.value as 'normal'|'large')}><option value="normal">Normal yazı</option><option value="large">Büyük yazı</option></select></label></div>;
}
