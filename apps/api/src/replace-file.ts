import {rename} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
/** Windows readers can briefly lock the old file. Retry only the local rename. */
export async function replaceFile(from:string,to:string,move=rename,pause:(ms:number)=>Promise<unknown>=delay){
 for(let attempt=0;;attempt++){
  try{await move(from,to);return}catch(e){
   if(attempt>=5||!['EPERM','EACCES','EBUSY'].includes((e as NodeJS.ErrnoException).code??''))throw e;
   await pause(25*2**attempt);
  }
 }
}
