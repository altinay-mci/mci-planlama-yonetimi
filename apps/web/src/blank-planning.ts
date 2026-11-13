export {blankStockPlan as blankPlan} from '../../../packages/core/src/blank-stock-plan.ts';
type CapacityItem={code:string;stock:number;unit:string;stage:string;name:string};
export function rawCapacity(bom:{code:string;quantity:number}[],items:Map<string,CapacityItem>){
 if(!bom.length)return {quantity:null,materials:[]};
 const grouped=new Map<string,number>();for(const b of bom)grouped.set(b.code,(grouped.get(b.code)??0)+b.quantity);
 const materials=[...grouped].map(([code,quantity])=>({code,quantity,item:items.get(code)}));
 if(materials.some(m=>!m.item||m.item.stage!=='raw'||!Number.isFinite(m.quantity)||m.quantity<=0))return {quantity:null,materials};
 return {quantity:Math.min(...materials.map(m=>Math.floor((Math.max(0,m.item!.stock)+1e-9)/m.quantity))),materials};
}
export function blankAttributes(code:string,name:string){
 const text=code+' '+name;
 return {material:/(?:^|-)PM(?:-|$)|HSS-E-PM|PM Malzeme/i.test(text)?'PM':/(?:^|-)HSS(?:-|$)|HSS-E|HSS Malzeme/i.test(text)?'HSS':'unknown',channel:/^HL-/i.test(code)?'HL':/^ST-/i.test(code)?'ST':'unknown',din:text.match(/(?:-D|DIN\s*-?\s*)(371|374|376|5156)\b/i)?.[1]??'unknown'};
}
