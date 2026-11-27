import {BadRequestException,ForbiddenException} from '@nestjs/common';

export const operationNames=['ProductionRequest','WorkOrderCreate','WorkOrderActivate','WorkOrderUpdate','WorkOrderDelete','OperationReport','OperationCorrection','MasterDataWrite'] as const;
export type PlanningOperation=typeof operationNames[number];
export type PlanningTarget={mode:string;firmCode:string;database:string;apiOrigin:string;sqlServer:string;year:number;firmNo:number;branchNo:number};
export type PlanningPolicy={target:PlanningTarget;operations:Partial<Record<PlanningOperation,boolean>>};
const fail=():never=>{throw new BadRequestException('Planlama hedefi doğrulanamadı. Test koruması yalnız SBACNC_TEST bağlantısına izin verir.');};
export function validateTarget(target:PlanningTarget):void{
 if(!target||target.mode!=='Test'||target.firmCode!=='SBACNC_TEST'||target.database!=='MikroDesktop_SBACNC_TEST'||!target.sqlServer?.trim()||!Number.isInteger(target.year)||target.year<2000||!Number.isInteger(target.firmNo)||target.firmNo<0||!Number.isInteger(target.branchNo)||target.branchNo<0)fail();
 try{const u=new URL(target.apiOrigin);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)fail();}catch{fail();}
}
export function localPlanningPolicy():PlanningPolicy{
 let target:PlanningTarget;try{target=JSON.parse(process.env.MCI_PLANNING_TARGET??'null');}catch{fail();}
 validateTarget(target!);
 const enabled=(process.env.MCI_PLANNING_OPERATIONS??'').split(',').map(s=>s.trim()).filter(Boolean);
 if(enabled.some(s=>!operationNames.includes(s as PlanningOperation)))throw new BadRequestException('Bilinmeyen planlama yazma izni.');
 return {target:target!,operations:Object.fromEntries(operationNames.map(n=>[n,enabled.includes(n)]))};
}
export function requireOperation(policy:PlanningPolicy,operation:PlanningOperation):void{
 validateTarget(policy.target);
 if(policy.operations?.[operation]!==true)throw new ForbiddenException('Planlama yazma izni kapalı: '+operation);
}
export function validateApiTarget(target:PlanningTarget,settings:{baseUrl:string;firmCode:string;year:number;firmNo:number;branchNo:number}):void{
 validateTarget(target);
 if(settings.firmCode!==target.firmCode||settings.year!==target.year||settings.firmNo!==target.firmNo||settings.branchNo!==target.branchNo)fail();
 try{if(new URL(settings.baseUrl).href!==new URL(target.apiOrigin).href)fail();}catch{fail();}
}
export function validateSqlTarget(target:PlanningTarget,settings:{server:string;database:string}):void{
 validateTarget(target);if(settings.server!==target.sqlServer||settings.database!==target.database)fail();
}
export function requireReadQuery(payload:Record<string,unknown>):void{
 const sql=payload.SQLSorgu;
 if(Object.keys(payload).some(k=>k!=='SQLSorgu')||typeof sql!=='string'||sql.length>200000||!/^SELECT\s/i.test(sql)||/;|--|\/\*|\*\/|\b(INSERT|UPDATE|DELETE|MERGE|DROP|TRUNCATE|EXEC(?:UTE)?|ALTER|CREATE|INTO|GRANT|REVOKE|DENY|BACKUP|RESTORE|DBCC|WAITFOR|OPENROWSET|OPENQUERY|OPENDATASOURCE|BULK|SHUTDOWN|KILL|USE|SET)\b|\bxp_/i.test(sql))throw new ForbiddenException('Yalnız veri okuma sorguları kullanılabilir.');
}
export function operationForMethod(method:string,payload:Record<string,unknown>={}):PlanningOperation|null{
 if(method==='SqlVeriOkuV2')return null;
 if(method==='KayitKaydetV2'){
  const tables=payload.Tablo as {No:string;KayitTipi:string}[];
  if(!Array.isArray(tables)||tables.length!==1)throw new ForbiddenException('Tablo yazma izni doğrulanamadı.');
  if(!['0','1','2'].includes(tables[0].KayitTipi))throw new ForbiddenException('Kayıt işlem türü doğrulanamadı.');
  if(String(tables[0].No)==='60')return tables[0].KayitTipi==='2'?'WorkOrderDelete':tables[0].KayitTipi==='0'?'WorkOrderCreate':'WorkOrderUpdate';
  if(String(tables[0].No)==='141')return tables[0].KayitTipi==='0'?'OperationReport':'OperationCorrection';
  if(String(tables[0].No)==='59')return 'OperationCorrection';
  if(!['13','63','18','138','134','120','136','64','191','135'].includes(String(tables[0].No)))throw new ForbiddenException('Tablo yazma izni doğrulanamadı.');
 }
 const map:Record<string,PlanningOperation>={DahiliStokHareketKaydetV2:'OperationReport',UretimTalepKaydetV2:'ProductionRequest',UretimIsEmriOlusturV2:'WorkOrderCreate',OperasyonTamamlamaFisKaydetV2:'OperationReport',OperasyonTamamlamaFisDuzeltV2:'OperationCorrection',StokKaydetV2:'MasterDataWrite',KayitKaydetV2:'MasterDataWrite',UrunReceteKaydetV2:'MasterDataWrite',UrunRotaKaydetV2:'MasterDataWrite'};
 if(!Object.hasOwn(map,method))throw new ForbiddenException('Desteklenmeyen planlama yazma işlemi.');return map[method];
}

// Production is permitted only as a read-only bridge; requireOperation still uses validateTarget.
export function validateReadTarget(policy:PlanningPolicy):void{
 if(policy.target?.mode!=='ProductionReadOnly'){validateTarget(policy.target);return;}
 const t=policy.target;
 if(t.firmCode!=='SBACNC'||t.database!=='MikroDesktop_SBACNC'||!t.sqlServer?.trim()||!Number.isInteger(t.year)||t.year<2000||!Number.isInteger(t.firmNo)||t.firmNo<0||!Number.isInteger(t.branchNo)||t.branchNo<0||operationNames.some(n=>policy.operations?.[n]!==false))fail();
 try{const u=new URL(t.apiOrigin);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)fail();}catch{fail();}
}
