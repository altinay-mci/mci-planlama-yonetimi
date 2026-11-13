import type {RouteStep} from './route-selection.ts';
import type {ConsumableItem} from './consumable-use.ts';
import {routeTiming} from './route-timing.ts';
export type FlowStage='blank'|'semi'|'finished';
export type FlowRoute={productId:string;stage:string;code:string;revision:number;steps:RouteStep[];consumableItems?:ConsumableItem[];source?:{timeReview?:string[]}|null};
export type FlowSelection={stage:FlowStage;index?:number;key:number};
export type RawFlowLine={id:string;code:string;name:string;kg:number;group:number;preferred:boolean};
export function buildProductionFlow(data:any,routes:Partial<Record<FlowStage,FlowRoute>>,quantity:number){
 const item=data.items[0];
 const rawLines:RawFlowLine[]=data.blankRecipeLines?.length?data.blankRecipeLines.map((l:any)=>({id:l.id,code:l.rawCard?.code??'Kart bulunamadı',name:l.rawCard?.nameTr??'',kg:Number(l.kg),group:l.alternativeGroup,preferred:l.preferred})):data.blankRecipe&&data.rawCard?[{id:data.rawCard.id,code:data.rawCard.code,name:data.rawCard.nameTr,kg:Number(data.blankRecipe.quantity),group:0,preferred:false}]:[];
 const rawGroups=[...new Set(rawLines.map(l=>l.group))].sort((a,b)=>a-b).map(group=>({group,alternative:group>0,lines:rawLines.filter(l=>l.group===group)}));
 const stages=(['blank','semi','finished']as const).map(stage=>{const route=routes[stage];return {stage,label:{blank:'Blank',semi:'Yarı mamul',finished:'Mamul'}[stage],code:stage==='finished'?item.finishedCode:item[stage].code,name:stage==='finished'?item.finishedName:item[stage].nameTr,route,timing:route?{...routeTiming(stage,route.steps,quantity),...(route.source?.timeReview?.length?{complete:false}:{})}:null};});
 const timings=stages.map(s=>s.timing);const allLoaded=timings.every(Boolean);const valid=allLoaded&&timings.every(t=>t!.valid);const complete=valid&&timings.every(t=>t!.complete);
 return {rawGroups,stages,operationCount:stages.reduce((n,s)=>n+(s.route?.steps.length??0),0),missingCenters:stages.reduce((n,s)=>n+(s.route?.steps.filter(o=>!o.workCenterCode.trim()).length??0),0),complete,totalSeconds:valid?timings.reduce((n,t)=>n+t!.totalSeconds!,0):null};
}
