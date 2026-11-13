export function canConfirmProductionRequest(creation:{allowed?:boolean;manualAllowed?:boolean}|undefined,preview:{noNeedConfirmed?:boolean}|null,busy:boolean){
 return !busy&&!!preview&&(creation?.allowed===true||creation?.manualAllowed===true&&preview.noNeedConfirmed===true);
}
