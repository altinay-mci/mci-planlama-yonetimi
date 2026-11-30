import type {Diameter} from '@mci/core';

function nominalSize(label:string):number{
  const value=label.replace(',', '.').match(/\d+(?:\.\d+)?(?:[ -]+\d+\/\d+|\/\d+)?/)?.[0];
  if(!value)return Infinity;
  const mixed=value.match(/^(\d+)[ -]+(\d+)\/(\d+)$/);
  if(mixed)return Number(mixed[1])+Number(mixed[2])/Number(mixed[3]);
  const fraction=value.match(/^(\d+)\/(\d+)$/);
  return fraction?Number(fraction[1])/Number(fraction[2]):Number(value);
}

export function sortedDiameters(diameters:Diameter[]):Diameter[]{
  return [...diameters].sort((a,b)=>nominalSize(a.label)-nominalSize(b.label));
}
