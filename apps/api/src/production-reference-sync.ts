import {ProductionReferenceDelete,type ReferenceDeleteInput} from './production-reference-delete.js';
import {referenceFields,readReferenceFields} from './reference-fields.js';
import {fingerprint} from './mikro-transfer.model.js';
import {referenceInput,operationDetailInput} from './production-reference-input.js';
import {BadRequestException,ConflictException,Injectable} from '@nestjs/common';
import {DataSource} from 'typeorm';
import {randomUUID} from 'node:crypto';
import {MikroApiService} from './mikro-api.service.js';
import {ProductionReference} from './production.entities.js';
import {ChangeEntity} from './entities.js';
import {equalRow,sqlText} from './mikro-transfer.model.js';
import {referenceTables} from './production-reference-tables.js';
export {referenceTables} from './production-reference-tables.js';
type Kind=keyof typeof referenceTables;
export function referenceRow(kind:Kind,code:string,name:string,d:any){const spec=referenceTables[kind];const row:Record<string,unknown>={[spec.code]:code,[spec.name]:name};if(kind==='center'){for(let i=0;i<5;i++)row['IsM_GrupKodu'+(i+1)]=d.groups?.[i]??'';row.IsM_MakinaKodu=d.machineCode??'';}if(kind==='machine')row.mak_grup_kod=d.groups?.[0]??'';return {...row,...referenceFields(kind,d.fields??{})};}
const cleanGuid=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toLowerCase();
// Mikro rejects new details with zero run time. The 1-second compatibility value is never a product/job time source.
function detailRow(code:string,d:any,creating=false){return {Opd_OpKodu:code,Opd_ismerkezi_tipi:d.workCenterType==='group'?1:0,Opd_IsmerkeziorGrupKod:d.workCenterCode,Opd_SabitHazirlikSuresi:d.setupSeconds??0,Opd_OperasyonSuresi:creating&&Number(d.runSeconds??0)<=0?1:d.runSeconds??0,Opd_UretimMiktari:1,Opd_SabitOperasyonSuresi:0,Opd_Oncelik:1,Opd_Asgari_Miktar:0,Opd_Azami_Miktar:0,Opd_special1:d.label,...referenceFields('detail',d.fields??{})};}
type Client={firmCode?:string;call:(method:string,payload:Record<string,unknown>)=>Promise<any>;read:(sql:string)=>Promise<any[]>};
@Injectable()
export class ProductionReferenceSync{
 private deletion:ProductionReferenceDelete;
 constructor(private readonly data:DataSource,private readonly mikro:MikroApiService){this.deletion=new ProductionReferenceDelete(data,mikro)}
 deletePreview(input:ReferenceDeleteInput,role:string){return this.deletion.preview(input,role)}
 deleteConfirm(token:string,role:string){return this.deletion.confirm(token,role)}
 async refreshCatalog(role:string){
 return this.mikro.transferSession(role,undefined,async c=>{const result:{kind:Kind;row:any}[]=[];for(const kind of Object.keys(referenceTables) as Kind[]){const s=referenceTables[kind];for(let offset=0;;offset+=1000){const rows=await c.read(`SELECT * FROM dbo.${s.table} WHERE ${s.prefix}_iptal=0 ORDER BY ${s.code} OFFSET ${offset} ROWS FETCH NEXT 1000 ROWS ONLY`);result.push(...rows.map(row=>({kind,row})));if(rows.length<1000)break;if(offset>=20000)throw new BadRequestException('Tanım sayısı sınırı aşıldı.');}}const catalog=result;
 return this.data.transaction(async m=>{await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;IF @r<0 THROW 51000,'Kayıt işlemi sürüyor',1;");let imported=0;for(const {kind,row} of catalog){const spec=referenceTables[kind],code=String(row[spec.code]).trim();const existing=await m.findOneBy(ProductionReference,{kind,code});const d=existing?JSON.parse(existing.dataJson):{};if(d.localOnly||Object.keys(d.pendingFields??{}).length)continue;const next={...d,fields:readReferenceFields(kind,row),groups:kind==='center'?Array.from({length:5},(_,i)=>row['IsM_GrupKodu'+(i+1)]).filter(Boolean):kind==='machine'?[row.mak_grup_kod].filter(Boolean):[],machineCode:row.IsM_MakinaKodu??'',localOnly:false,mikroSync:{firmCode:c.firmCode,verifiedAt:new Date().toISOString()},revision:(d.revision??0)+1};await m.save(ProductionReference,{...(existing??{id:randomUUID()}),kind,code,name:String(row[spec.name]??code),active:true,dataJson:JSON.stringify(next)});imported++;}return {imported,total:catalog.length};});});
 }
 async auxiliary(role:string){return this.mikro.transferSession(role,undefined,async c=>({responsibilityCenters:await c.read('SELECT som_kod code,som_isim name FROM dbo.SORUMLULUK_MERKEZLERI WHERE som_iptal=0 ORDER BY som_kod'),units:await c.read("SELECT unit_DB_kod value,unit_ismi label FROM MikroDesktop.dbo.STOK_BIRIMLERI WHERE unit_iptal=0 AND unit_DB_kod<>N'' ORDER BY unit_ismi")}));}
 async details(code:string,role:string){
  const ref=await this.data.manager.findOneBy(ProductionReference,{kind:'operation',code,active:true});if(!ref)throw new BadRequestException('Operasyon bulunamadı.');const d=JSON.parse(ref.dataJson);
  return this.mikro.transferSession(role,undefined,async c=>{
   const rows=await c.read('SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_OpKodu='+sqlText(code)+' AND Opd_iptal=0 ORDER BY Opd_SatirNo'),local=d.localDetails??[];
   return {items:[...rows.map(r=>{
    const match=local.find((v:any)=>cleanGuid(v.id)===cleanGuid(r.Opd_Guid)||r.Opd_ExternalProgramId==='MCI-'+v.id),current={...r,...match?.pendingFields};
    return {...match,id:match?.id??cleanGuid(r.Opd_Guid),operationCode:code,label:current.Opd_special1||'Satır '+r.Opd_SatirNo,workCenterType:Number(current.Opd_ismerkezi_tipi)===1?'group':'center',workCenterCode:current.Opd_IsmerkeziorGrupKod,setupSeconds:Number(current.Opd_SabitHazirlikSuresi),runSeconds:Number(current.Opd_OperasyonSuresi),fields:readReferenceFields('detail',current),baselineHash:fingerprint(r),revision:match?.revision??0,mikroSync:match?.mikroSync??{firmCode:c.firmCode}};
   }),...local.filter((v:any)=>!rows.some(r=>cleanGuid(v.id)===cleanGuid(r.Opd_Guid)||r.Opd_ExternalProgramId==='MCI-'+v.id))]};
  });
 }
 async updateDetail(input:any,role:string){const parsed=operationDetailInput.safeParse({operationCode:input.operationCode,label:input.label,workCenterType:input.workCenterType,workCenterCode:input.workCenterCode,setupSeconds:input.setupSeconds,runSeconds:input.runSeconds,fields:input.fields});if(!parsed.success)throw new BadRequestException('Operasyon detayını kontrol edin.');referenceFields('detail',input.fields);const remote=await this.mikro.transferSession(role,undefined,c=>c.read(`SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_OpKodu=${sqlText(input.operationCode)} AND (Opd_Guid=${sqlText(input.detailId)} OR Opd_ExternalProgramId=${sqlText('MCI-'+input.detailId)})`));if(remote.length!==1||fingerprint(remote[0])!==input.baselineHash)throw new ConflictException('Mikro operasyon detayı değişti; yeniden açın.');return this.data.transaction(async m=>{await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;IF @r<0 THROW 51000,'Kayıt işlemi sürüyor',1;");const ref=await m.findOneByOrFail(ProductionReference,{kind:'operation',code:input.operationCode,active:true}),d=JSON.parse(ref.dataJson);d.localDetails??=[];const previous=d.localDetails.find((v:any)=>v.id===input.detailId);if((previous?.revision??0)!==input.revision)throw new ConflictException('Yerel detay değişti; yeniden açın.');const expected:any=detailRow(input.operationCode,parsed.data);
  // Omitted durations belong to product recipes; a location edit must not reset native legacy times.
  if(parsed.data.setupSeconds===undefined)delete expected.Opd_SabitHazirlikSuresi;
  if(parsed.data.runSeconds===undefined)delete expected.Opd_OperasyonSuresi;
  for(const key of ['Opd_UretimMiktari','Opd_SabitOperasyonSuresi','Opd_Oncelik','Opd_Asgari_Miktar','Opd_Azami_Miktar'])if(parsed.data.fields[key]===undefined)delete expected[key];
  if(input.label===(remote[0].Opd_special1||'Satır '+remote[0].Opd_SatirNo))delete expected.Opd_special1;const pendingFields=Object.fromEntries(Object.entries(expected).filter(([k,v])=>k!=='Opd_OpKodu'&&!this.same('detail',remote[0],{[k]:v})));const next={...previous,...parsed.data,setupSeconds:parsed.data.setupSeconds??Number(remote[0].Opd_SabitHazirlikSuresi),runSeconds:parsed.data.runSeconds??Number(remote[0].Opd_OperasyonSuresi),verifiedFields:expected,id:input.detailId,revision:input.revision+1,pendingFields,pendingBaseline:Object.fromEntries(Object.keys(pendingFields).map(k=>[k,remote[0][k]]))};d.localDetails=[...d.localDetails.filter((v:any)=>v.id!==input.detailId),next];ref.dataJson=JSON.stringify(d);await m.save(ref);await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'OPERATION_DETAIL_EDITED',detailsJson:JSON.stringify({code:input.operationCode,id:input.detailId,fields:Object.keys(pendingFields)}),createdAt:new Date()});return {saved:true};});}
 async card(kind:Kind,code:string,role:string){
  const ref=await this.data.manager.findOneBy(ProductionReference,{kind,code,active:true});if(!ref)throw new BadRequestException('Tanım bulunamadı.');const d=JSON.parse(ref.dataJson),spec=referenceTables[kind];
  return this.mikro.transferSession(role,undefined,async c=>{const rows=await c.read(`SELECT * FROM dbo.${spec.table} WHERE ${spec.code}=${sqlText(code)}`);if(rows.length>1)throw new ConflictException('Mikro kartı tekil değil.');const r=rows[0];return {kind,code,name:d.pendingFields?.[spec.name]??r?.[spec.name]??ref.name,groups:d.pendingFields?d.groups:(kind==='center'?Array.from({length:5},(_,i)=>r?.['IsM_GrupKodu'+(i+1)]).filter(Boolean):kind==='machine'?[r?.mak_grup_kod].filter(Boolean):d.groups??[]),machineCode:d.pendingFields?d.machineCode:r?.IsM_MakinaKodu??d.machineCode??'',fields:{...d.fields,...(r?readReferenceFields(kind,r):{}),...readReferenceFields(kind,d.pendingFields??{})},revision:d.revision??0,baselineHash:fingerprint(r??null),exists:Boolean(r)};});
 }
 async update(input:{kind:Kind;code:string;name:string;groups:string[];machineCode:string;fields:Record<string,unknown>;revision:number;baselineHash:string},role:string){
  const v=referenceInput.safeParse({kind:input.kind,code:input.code,name:input.name,groups:input.groups,machineCode:input.machineCode,fields:input.fields});if(!v.success)throw new BadRequestException(v.error.issues.map(i=>i.message).join(' '));referenceFields(input.kind,input.fields);
  const spec=referenceTables[input.kind];const remote=await this.mikro.transferSession(role,undefined,c=>c.read(`SELECT * FROM dbo.${spec.table} WHERE ${spec.code}=${sqlText(input.code)}`));if(remote.length>1||fingerprint(remote[0]??null)!==input.baselineHash)throw new ConflictException('Mikro kartı değişti; yeniden açın.');
  return this.data.transaction(async m=>{await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;IF @r<0 THROW 51000,'Kayıt işlemi sürüyor',1;");const ref=await m.findOneByOrFail(ProductionReference,{kind:input.kind,code:input.code,active:true}),d=JSON.parse(ref.dataJson);if((d.revision??0)!==input.revision)throw new ConflictException('Yerel kart değişti; yeniden açın.');const next={...d,groups:input.groups,machineCode:input.machineCode,fields:referenceFields(input.kind,input.fields),revision:input.revision+1};const expected=referenceRow(input.kind,input.code,input.name,next);next.pendingFields=Object.fromEntries(Object.entries(expected).filter(([key,value])=>key!==spec.code&&!this.same(input.kind,remote[0]??{},{[key]:value})));next.pendingBaseline=Object.fromEntries(Object.keys(next.pendingFields).map(key=>[key,remote[0]?.[key]??null]));ref.name=input.name;ref.dataJson=JSON.stringify(next);await m.save(ref);await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'PRODUCTION_REFERENCE_EDITED',detailsJson:JSON.stringify({kind:input.kind,code:input.code,fields:Object.keys(next.pendingFields)}),createdAt:new Date()});return {saved:true};});
 }
 private same(kind:string,row:any,expected:any){const normalized={...row,...readReferenceFields(kind,row)};return equalRow(normalized,{...expected,...readReferenceFields(kind,expected)});}
 private async applyPending(client:Client,kind:string,table:string,no:string,guid:string,where:string,old:any,state:any){
  if(this.same(kind,old,state.pendingFields))return;
  if(!this.same(kind,old,state.pendingBaseline??{}))throw new ConflictException('Mikro’da düzenlenen alanlar değişti; yeniden açın.');
  let failure:unknown;try{await client.call('KayitKaydetV2',{Tablo:[{No:no,KayitTipi:'1'}],Kayit:[{[guid]:old[guid],...state.pendingFields}]})}catch(e){failure=e;}const rows=await client.read(`SELECT * FROM dbo.${table} WHERE ${where}`);if(rows.length!==1||!this.same(kind,rows[0],state.pendingFields)){if(failure)throw failure;throw new ConflictException('Mikro güncellemesi doğrulanamadı.');}
 }
 async sync(kind:Kind|'detail',code:string,detailId:string|undefined,role:string){
  return this.mikro.transferSession(role,undefined,async client=>{
   const cache=new Set<string>();
   const ensure=async(k:Kind,c:string,dependency=false):Promise<void>=>{
    if(cache.has(k+':'+c))return;const spec=referenceTables[k];const rows=await client.read(`SELECT * FROM dbo.${spec.table} WHERE ${spec.code}=${sqlText(c)}`);
    if(rows.length>1)throw new ConflictException(c+': Mikro kodu tekil değil.');
    if(rows[0]&&rows[0][spec.prefix+'_iptal'])throw new ConflictException(c+': Mikro kartı iptal edilmiş.');
    if(rows.length&&dependency){cache.add(k+':'+c);return;}
    const ref=await this.data.manager.findOneBy(ProductionReference,{kind:k,code:c,active:true});if(!ref)throw new BadRequestException(c+': Yerel tanım bulunamadı.');
    const d=JSON.parse(ref.dataJson);const validation=referenceInput.safeParse({kind:k,code:ref.code,name:ref.name,groups:d.groups??[],machineCode:d.machineCode??''});if(!validation.success)throw new BadRequestException(validation.error.issues.map(i=>i.message).join(' '));const expected=referenceRow(k,ref.code,ref.name,d);
    if(rows.length){if(Object.keys(d.pendingFields??{}).length)await this.applyPending(client,k,spec.table,spec.no,spec.prefix+'_Guid',`${spec.code}=${sqlText(c)}`,rows[0],d);else if(!this.same(k,rows[0],expected))throw new ConflictException(c+': Mikro’da aynı kod farklı bilgilerle mevcut; üzerine yazılmadı.');}
    else{
     if(k==='center'){for(const group of d.groups??[])await ensure('group',group,true);if(d.machineCode)await ensure('machine',d.machineCode,true);}
     if(k==='machine'){if((d.groups??[]).length>1)throw new BadRequestException('Mikro makine kartında tek grup seçilebilir.');for(const group of d.groups??[])await ensure('machinegroup',group,true);}
     await this.insert(client,spec.table,spec.no,`${spec.code}=${sqlText(c)}`,{...expected,[spec.prefix+'_Guid']:ref.id,[spec.prefix+'_ExternalProgramId']:'MCI-'+ref.id});
    }
    await this.mark(ref.id,ref.name,undefined,rows.length?'verified':'created',d.revision??0,client.firmCode);cache.add(k+':'+c);
   };
   if(kind!=='detail')await ensure(kind,code);
   else{
    const ref=await this.data.manager.findOneBy(ProductionReference,{kind:'operation',code,active:true});if(!ref)throw new BadRequestException('Operasyon bulunamadı.');
    const d=JSON.parse(ref.dataJson),detail=d.localDetails?.find((x:any)=>x.id===detailId);if(!detail)throw new BadRequestException('Operasyon detayı bulunamadı.');
    await ensure('operation',code,true);await ensure(detail.workCenterType,detail.workCenterCode,true);
    const rows=await client.read(`SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_OpKodu=${sqlText(code)}`);
    const ext='MCI-'+detail.id;
    const existing=rows.filter(r=>r.Opd_ExternalProgramId===ext||cleanGuid(r.Opd_Guid)===cleanGuid(detail.id));
    if(existing.length>1)throw new ConflictException('Mikro operasyon detayı tekil değil.');
    const expected=detail.verifiedFields??{...detailRow(code,detail,true),Opd_ExternalProgramId:ext};
    if(existing.length){if(existing[0].Opd_iptal)throw new ConflictException('Mikro operasyon detayı iptal edilmiş.');if(detail.pendingFields)await this.applyPending(client,'detail','URETIM_OPERASYON_DETAYLARI','135','Opd_Guid',`Opd_Guid=${sqlText(existing[0].Opd_Guid)}`,existing[0],detail);else if(!this.same('detail',existing[0],expected))throw new ConflictException('Mikro’daki operasyon detayı farklı; üzerine yazılmadı.');}
    else{const line=Math.max(-1,...rows.map(r=>Number(r.Opd_SatirNo)))+1;await this.insert(client,'URETIM_OPERASYON_DETAYLARI','135',`Opd_Guid=${sqlText(detail.id)}`,{...expected,Opd_Guid:detail.id,Opd_SatirNo:line});}
    await this.mark(ref.id,ref.name,detail.id,existing.length?'verified':'created',detail.revision??0,client.firmCode);
   }
   return {ok:true,firmCode:(await this.mikro.status(role)).settings.firmCode,kind,code,detailId,message:'Seçili Mikro firmasında kayıt doğrulandı.'};
  });
 }
 private async insert(client:Client,table:string,no:string,where:string,row:Record<string,unknown>){
  let failure:unknown;try{await client.call('KayitKaydetV2',{Tablo:[{No:no,KayitTipi:'0'}],Kayit:[row]})}catch(e){failure=e;}
  // Read back even after a timeout: a successful remote write must never be repeated blindly.
  const rows=await client.read(`SELECT * FROM dbo.${table} WHERE ${where}`);
  if(rows.length!==1||!this.same(Object.keys(referenceTables).find(k=>referenceTables[k as Kind].table===table)??'detail',rows[0],Object.fromEntries(Object.entries(row).filter(([key])=>!/_Guid$/i.test(key))))){if(failure)throw failure;throw new ConflictException('Mikro kayıt sonucu doğrulanamadı. Yeniden aktarım öncesinde durum kontrol edilir.');}
 }
 private async mark(id:string,name:string,detailId:string|undefined,status:string,revision?:number,firmCode?:string){return this.data.transaction(async m=>{
  const lock=await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;SELECT @r AS result;");if(lock[0].result<0)throw new ConflictException('Yerel kayıt işlemi sürüyor; yeniden doğrulayın.');const ref=await m.findOneByOrFail(ProductionReference,{id});if(ref.name!==name)throw new ConflictException('Yerel tanım değişti; Mikro kaydı oluşmuş olabilir. Yeniden kontrol edin.');
  const d=JSON.parse(ref.dataJson),stamp={firmCode,verifiedAt:new Date().toISOString(),status};if(!detailId&&revision!==undefined&&(d.revision??0)!==revision)throw new ConflictException('Yerel kart değişti; yeniden doğrulayın.');
  if(detailId){const detail=d.localDetails?.find((x:any)=>x.id===detailId);if(!detail||(detail.revision??0)!==revision)throw new ConflictException('Yerel detay değişti; yeniden kontrol edin.');detail.mikroSync=stamp;delete detail.pendingFields;delete detail.pendingBaseline;}else{d.localOnly=false;d.mikroSync=stamp;delete d.pendingFields;delete d.pendingBaseline;}
  ref.dataJson=JSON.stringify(d);await m.save(ref);await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'PRODUCTION_REFERENCE_MIKRO_SYNC',detailsJson:JSON.stringify({kind:ref.kind,code:ref.code,detailId,...stamp}),createdAt:new Date()});
 });}
}
