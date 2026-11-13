export type ConsumableUse={consumableId:string;quantity:number;unitIndex:number};
export type ConsumableItem={id:string;code:string;name:string;accountCode:string;category:string;active:boolean;units:{index:number;name:string;factor:number}[]};
export function validUse(use:ConsumableUse){return Boolean(use.consumableId)&&Number.isFinite(use.quantity)&&use.quantity>0&&use.quantity<=1000000&&Math.abs(use.quantity-Number(use.quantity.toFixed(9)))<1e-12&&Number.isInteger(use.unitIndex)&&use.unitIndex>=1&&use.unitIndex<=4;}
export function parseUseQuantity(text:string){return /^(?:\d+(?:[.,]\d{0,9})?|[.,]\d{1,9})$/.test(text)?Number(text.replace(',','.')):NaN;}
