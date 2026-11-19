import type {ConsumableUse} from './consumable-use';
import {resolveOperationLocation,type OperationLocationDetail} from '../../../packages/core/src/operation-location.ts';
export type OperationDetail={id:string;label:string;operationCode:string;workCenterType:'center'|'group';workCenterCode:string;setupSeconds:number;runSeconds:number;mikroSync?:{verifiedAt:string;firmCode:string}};
export type Reference={localOnly?:boolean;mikroSync?:{verifiedAt:string;firmCode:string};code:string;name:string;groups:string[];machineCode?:string;details?:OperationDetail[]};
export type RouteReferences={operations:Reference[];workCenters:Reference[];groups:Reference[];machines?:Reference[];machineGroups?:Reference[];locationDetails?:OperationLocationDetail[]};
export type RouteStep={operationCode:string;description:string;workCenterType:'center'|'group';workCenterCode:string;setupSeconds:number;runSeconds:number;operationDetailId?:string;locationSource?:'operation-detail';copySource?:{routeId:string;revision:number;index:number;emptyCenter?:boolean};consumables?:ConsumableUse[]};
export function operationRouteLocation(step:RouteStep,refs:RouteReferences,quantity:number){
 if(refs.locationDetails===undefined)return {step,issue:undefined};
 const decision=resolveOperationLocation(step.operationCode,quantity,refs.locationDetails,step.operationDetailId);
 return {step:decision.detail?{...step,workCenterType:decision.detail.workCenterType,workCenterCode:decision.detail.workCenterCode,locationSource:'operation-detail' as const}:step,issue:decision.issue};
}
export function matchesRouteContext(route:{productId:string;stage:string}|null,productId:string,stage:string):boolean{return Boolean(route&&route.productId.toLowerCase()===productId.toLowerCase()&&route.stage===stage);}
export function selectOperation(step:RouteStep,code:string,operations:Reference[]):RouteStep{
 const previous=operations.find(o=>o.code===step.operationCode);const next=operations.find(o=>o.code===code);
 return {...step,operationDetailId:step.operationCode===code?step.operationDetailId:undefined,copySource:step.operationCode===code?step.copySource:undefined,operationCode:code,description:!step.description.trim()||step.description===previous?.name?next?.name??'':step.description};
}
export function selectLocationType(step:RouteStep,type:'center'|'group'):RouteStep{return {...step,workCenterType:type,workCenterCode:type===step.workCenterType?step.workCenterCode:''};}
export function validRouteStep(step:RouteStep,refs:RouteReferences,allowMissingCenter=false):boolean{return refs.operations.some(o=>o.code===step.operationCode)&&((step.workCenterType==='group'?refs.groups:refs.workCenters).some(c=>c.code===step.workCenterCode)||allowMissingCenter&&step.workCenterType==='center'&&step.workCenterCode==='')&&[step.setupSeconds,step.runSeconds].every(n=>Number.isInteger(n)&&n>=0&&n<=2147483647);}
