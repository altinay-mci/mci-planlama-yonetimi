import type {RouteStep} from './route-selection.ts';
export type TimingStage='blank'|'semi'|'finished';
const validSeconds=(n:number)=>Number.isInteger(n)&&n>=0&&n<=2147483647;
export function missingBlankGrinding(stage:string,steps:RouteStep[]):boolean{
 if(stage!=='blank'||!steps.some(s=>s.operationCode.trim()))return false;
 const grinding=steps.filter(s=>s.operationCode.trim().toUpperCase()==='CG');
 return grinding.length===0||grinding.some(s=>!validSeconds(s.runSeconds)||s.runSeconds===0);
}
export function routeTiming(stage:string,steps:RouteStep[],quantity:number){
 const validQuantity=Number.isSafeInteger(quantity)&&quantity>0&&quantity<=1_000_000;
 const validTimes=steps.every(s=>validSeconds(s.setupSeconds)&&validSeconds(s.runSeconds));
 const setupSeconds=steps.reduce((sum,s)=>sum+(validSeconds(s.setupSeconds)?s.setupSeconds:0),0);
 const runSecondsPerPiece=steps.reduce((sum,s)=>sum+(validSeconds(s.runSeconds)?s.runSeconds:0),0);
 const safeTotal=validQuantity&&Number.isSafeInteger(setupSeconds+runSecondsPerPiece*quantity);
 const valid=validTimes&&validQuantity&&safeTotal;
 const missingGrinding=missingBlankGrinding(stage,steps);
 const definedOperations=steps.every(s=>s.operationCode.trim());
 return {setupSeconds,runSecondsPerPiece,processingSeconds:valid?runSecondsPerPiece*quantity:null,totalSeconds:valid?setupSeconds+runSecondsPerPiece*quantity:null,missingGrinding,complete:valid&&steps.length>0&&definedOperations&&!missingGrinding,valid};
}
export function durationText(value:number):string{
 const hours=Math.floor(value/3600),minutes=Math.floor(value%3600/60),seconds=value%60;
 return [hours?`${hours} sa`:null,minutes?`${minutes} dk`:null,seconds||!value?`${seconds} sn`:null].filter(Boolean).join(' ');
}
