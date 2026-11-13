import {BadRequestException} from '@nestjs/common';
// Retain explicit edits, including returning a value to the imported original.
export function mergeImportedPatch(previous:any[]=[],source:any[],index:string,identity:Record<string,unknown>,changes:{position:number;values:Record<string,unknown>}[]){
 const sorted=[...source].sort((a,b)=>Number(a[index])-Number(b[index]));const result=previous.map(r=>({...r}));
 for(const change of changes){const row=sorted[change.position];if(!row)throw new BadRequestException('Kaynak satır eşlemesi bulunamadı.');let patch=result.find(r=>Number(r[index])===Number(row[index]));if(!patch){patch={...identity,[index]:row[index]};result.push(patch)}Object.assign(patch,change.values)}
 return result;
}
