export const accents=[
 {id:'original',label:'MCi · Mevcut',color:'#ad5119',soft:'#fcf2e9',hover:'#8b3e12'},
 {id:'blue',label:'Mavi',color:'#2455b8',soft:'#edf3ff',hover:'#1b408c'},
 {id:'teal',label:'Petrol',color:'#126b74',soft:'#eaf6f7',hover:'#0d5057'},
 {id:'emerald',label:'Zümrüt',color:'#16704f',soft:'#eaf6f0',hover:'#10543b'},
 {id:'forest',label:'Orman',color:'#426529',soft:'#f0f5e9',hover:'#314c1f'},
 {id:'violet',label:'Mor',color:'#7040a5',soft:'#f4edfb',hover:'#54307c'},
 {id:'indigo',label:'İndigo',color:'#4b50ac',soft:'#efeffc',hover:'#383c81'},
 {id:'burgundy',label:'Bordo',color:'#963653',soft:'#fbecf1',hover:'#71293e'},
 {id:'rose',label:'Gül',color:'#a13d69',soft:'#fbeef4',hover:'#792e4f'},
 {id:'slate',label:'Arduvaz',color:'#4e6073',soft:'#eff3f7',hover:'#3a4856'},
 {id:'bronze',label:'Bronz',color:'#836126',soft:'#f8f3e8',hover:'#62491c'}
] as const;
export type Accent=typeof accents[number]['id'];
export function validAccent(value:unknown):Accent{return accents.some(a=>a.id===value)?value as Accent:'original'}
