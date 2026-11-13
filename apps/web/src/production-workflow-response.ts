/** Empty or non-workflow responses must never trigger a status request without an id. */
export function readProductionWorkflow(value:any){
 if(!value||typeof value.id!=='string'||!/^([\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12})$/i.test(value.id)||!['ready','running','failed','done'].includes(value.status))return null;
 return value;
}
