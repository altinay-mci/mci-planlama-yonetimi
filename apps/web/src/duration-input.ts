export function minutesToSeconds(value:string):number{
 const text=value.trim().replace(',','.');if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return NaN;
 const seconds=Math.round(Number(text)*60);return Number.isSafeInteger(seconds)&&seconds>=0&&seconds<=2147483647?seconds:NaN;
}
export function secondsToMinutes(value:number):string{return Number.isInteger(value)&&value>=0&&value<=2147483647?String(Number((value/60).toFixed(6))):'';}
