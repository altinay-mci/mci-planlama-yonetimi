export type TreeSearchItem={code:string;name:string;shortCode?:string;orderCode?:string;stage:string;bom?:{code:string;quantity:number}[]};
export function treeSearchScope(items:TreeSearchItem[],query:string){
 const normalize=(value:string)=>value.trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');const q=normalize(query);if(!q)return null;
 const byCode=new Map(items.map(i=>[i.code,i])),parents=new Map<string,string[]>();
 for(const item of items)for(const b of item.bom??[])parents.set(b.code,[...(parents.get(b.code)??[]),item.code]);
 const exact=items.filter(i=>[i.code,i.shortCode??'',i.orderCode??''].some(v=>normalize(v)===q));
 const roots=exact.length?exact:items.filter(i=>normalize([i.code,i.name,i.shortCode??'',i.orderCode??''].join(' ')).includes(q));
 const result=new Set<string>(),downSeen=new Set<string>(),upSeen=new Set<string>();
 const down=(code:string)=>{if(downSeen.has(code))return;downSeen.add(code);result.add(code);for(const b of byCode.get(code)?.bom??[])down(b.code)};
 const up=(code:string)=>{if(upSeen.has(code))return;upSeen.add(code);result.add(code);for(const parent of parents.get(code)??[])up(parent)};
 for(const root of roots){down(root.code);if(root.stage==='blank'||root.stage==='semi')up(root.code)}
 return result;
}
/** A partial query displays all matching chains before a Blank is selected. */
export function treeVisibleColumns<T extends TreeSearchItem>(items:T[],matching:Set<string>|null,blank:string,semi:string){
 const parents=new Map<string,T[]>();for(const item of items)for(const b of item.bom??[])parents.set(b.code,[...(parents.get(b.code)??[]),item]);
 const blanks=items.filter(i=>i.stage==='blank'&&(!matching||matching.has(i.code))).sort((a,b)=>a.code.localeCompare(b.code));
 const selectedBlank=blanks.find(i=>i.code===blank)??(matching&&blanks.length===1?blanks[0]:undefined);
 const semis=(selectedBlank?(parents.get(selectedBlank.code)??[]):matching?items:[]).filter(i=>i.stage==='semi'&&(!matching||matching.has(i.code)));
 const selectedSemi=semis.find(i=>i.code===semi)??(matching&&semis.length===1?semis[0]:undefined);
 const candidates=selectedSemi?(parents.get(selectedSemi.code)??[]):selectedBlank?semis.flatMap(i=>parents.get(i.code)??[]):matching?items:[];
 const finished=[...new Map(candidates.filter(i=>i.stage==='finished'&&(!matching||matching.has(i.code))).map(i=>[i.code,i])).values()];
 return {blanks,selectedBlank,semis,selectedSemi,finished};
}
