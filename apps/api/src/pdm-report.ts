export interface CheckProduct{id:string;code:string;nameTr:string;articleCode:string;shortCode:string;orderCode:string;sheet:string|null;row:string|null}
export function groupPdmChecks(rows:CheckProduct[]){
  const byShort=new Map<string,CheckProduct[]>();const byArticle=new Map<string,CheckProduct[]>();
  for(const row of rows){if(row.shortCode===null||row.articleCode===null)continue;row.id=row.id.toLowerCase();for(const [map,key]of [[byShort,row.shortCode],[byArticle,row.articleCode]] as const){if(!map.has(key))map.set(key,[]);map.get(key)!.push(row);}}
  const sharedCodes=[...byShort].filter(([,products])=>new Set(products.map(p=>p.articleCode)).size>1).map(([shortCode,products])=>({key:shortCode,shortCode,articleCodes:[...new Set(products.map(p=>p.articleCode))].sort(),count:products.length,products})).sort((a,b)=>a.key.localeCompare(b.key));
  const familyConflicts=[...byArticle].filter(([,products])=>new Set(products.map(p=>p.shortCode)).size>1).map(([articleCode,products])=>({key:articleCode,articleCode,shortCodes:[...new Set(products.map(p=>p.shortCode))].sort(),count:products.length,products})).sort((a,b)=>a.key.localeCompare(b.key));
  return {sharedCodes,familyConflicts,affectedProducts:new Set([...sharedCodes,...familyConflicts].flatMap(g=>g.products.map(p=>p.id))).size};
}
