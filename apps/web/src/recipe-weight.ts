/** UI grams, stored/API kilograms (decimal(28,9)); gram input permits six decimals. */
export function gramsInputToKg(value:string):number|null{
 const normalized=value.trim().replace(',','.');
 if(!/^(?:\d+(?:\.\d{1,6})?|\.\d{1,6})$/.test(normalized))return null;
 const grams=Number(normalized);if(!Number.isFinite(grams)||grams<=0||grams>100_000_000)return null;
 const [whole,fraction='']=normalized.split('.');
 const micrograms=BigInt(whole||'0')*1_000_000n+BigInt(fraction.padEnd(6,'0'));
 return Number(micrograms)/1_000_000_000;
}
export function kgToGramsInput(value:string|number):string{
 const kg=Number(value);if(!Number.isFinite(kg)||kg<=0)return '';
 return (kg*1000).toFixed(6).replace(/\.?0+$/,'').replace('.',',');
}
