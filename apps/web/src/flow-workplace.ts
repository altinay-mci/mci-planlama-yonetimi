export type WorkplaceReference={code:string;name:string;groups?:string[]};
export type WorkplaceCatalog={groups:WorkplaceReference[];workCenters:WorkplaceReference[]};
const normalized=(code:string)=>code.trim().toUpperCase();
export function flowWorkplace(step:{workCenterType?:string;workCenterCode:string},catalog:WorkplaceCatalog){
 const code=step.workCenterCode.trim(),isGroup=step.workCenterType==='group';
 if(!code)return {code:'',name:'Tanımlanmamış',isGroup,machines:[] as WorkplaceReference[],assigned:false,found:false};
 const reference=(isGroup?catalog.groups:catalog.workCenters).find(r=>normalized(r.code)===normalized(code));
 const machines=isGroup?catalog.workCenters.filter(r=>r.groups?.some(group=>normalized(group)===normalized(code))).sort((a,b)=>a.code.localeCompare(b.code)):reference?[reference]:[];
 return {code:reference?.code??code,name:reference?.name??(isGroup?'Grup tanımı bulunamadı':'Makine tanımı bulunamadı'),isGroup,machines,assigned:!isGroup,found:Boolean(reference)};
}
