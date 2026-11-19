import type {SchemeConfig} from '@mci/core';
/** Compare physical option codes, not import hashes, option IDs or coating. */
export function semiIdentity(config:SchemeConfig,features:Record<string,string>){
 const f:Record<string,string>={cooling:features.cooling??'EXTERNAL',direction:features.direction??'RIGHT'};
 for(const c of config.components){
  if(c.key==='mainGroup'||c.key==='coating')continue;
  const d=config.diameters.find(d=>d.key===features.diameter);
  const value=c.key==='blank'&&features.blank==='0'?'0'.repeat(c.width):c.key==='diameter'?d?.label:c.fixed??(c.derived==='diameterPitch'?d?.pitchCode:c.options?.find(o=>(o.id??o.code)===features[c.key])?.code);
  if(value===undefined)throw new Error(c.label+' fiziksel eşlemesi doğrulanamadı.');
  f[c.key]=value;
 }
 return JSON.stringify({system:config.threadSystem,features:Object.entries(f).sort(([a],[b])=>a.localeCompare(b))});
}
