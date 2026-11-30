import {BadRequestException,ConflictException,ForbiddenException} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import {DataSource,EntityManager} from 'typeorm';
import {ProductionReference,ProductionRoute,ProductionTemplate} from './production.entities.js';
import {ChangeEntity} from './entities.js';
import {MikroApiService} from './mikro-api.service.js';
import {fingerprint,sqlText} from './mikro-transfer.model.js';
import {referenceTables} from './production-reference-tables.js';
export type ReferenceDeleteInput={kind:keyof typeof referenceTables|'detail';code:string;detailId?:string};
type Client={firmCode?:string;read:(sql:string)=>Promise<any[]>;call:(method:string,payload:any)=>Promise<any>};
const equal=(a:unknown,b:unknown)=>String(a??'').trim().toLocaleLowerCase('tr')===String(b??'').trim().toLocaleLowerCase('tr');
const guid=(v:unknown)=>String(v??'').replace(/[{}]/g,'').toLowerCase();
export function localReferenceUses(input:ReferenceDeleteInput,refs:any[],routes:any[]){
 const reasons:string[]=[];for(const r of refs){const d=JSON.parse(r.dataJson);if(input.kind==='operation'&&r.kind==='operation'&&equal(r.code,input.code)&&d.localDetails?.length)reasons.push('Yerel operasyon detayları var; önce bu detayları kaldırın.');
 if(input.kind==='group'&&r.kind==='center'&&d.groups?.some((g:string)=>equal(g,input.code)))reasons.push('İş merkezi: '+r.code);
 if(input.kind==='machinegroup'&&r.kind==='machine'&&d.groups?.some((g:string)=>equal(g,input.code)))reasons.push('Makine: '+r.code);
 if(input.kind==='machine'&&r.kind==='center'&&equal(d.machineCode,input.code))reasons.push('İş merkezi: '+r.code);
 for(const detail of d.localDetails??[])if(['center','group'].includes(input.kind)&&detail.workCenterType===input.kind&&equal(detail.workCenterCode,input.code))reasons.push('Operasyon detayı: '+r.code+' / '+detail.label);
 }
 for(const r of routes){const steps=JSON.parse(r.stepsJson);if(steps.some((s:any)=>['operation','detail'].includes(input.kind)?equal(s.operationCode,input.code):(input.kind==='center'||input.kind==='group')&&(s.workCenterType??'center')===input.kind&&equal(s.workCenterCode,input.code)))reasons.push('Yerel rota / şablon: '+r.id);}
 return [...new Set(reasons)];
}
export class ProductionReferenceDelete{
 private tickets=new Map<string,{input:ReferenceDeleteInput;hash:string;expires:number;busy?:boolean}>();
 constructor(private data:DataSource,private mikro:MikroApiService){}
 private planner(role:string){if(role!=='planlama')throw new ForbiddenException('Silme işlemi Planlama yetkisi gerektirir.');}
 private async snapshot(m:EntityManager,c:Client,input:ReferenceDeleteInput){
 const kind=input.kind==='detail'?'operation':input.kind;const ref=await m.findOneBy(ProductionReference,{kind,code:input.code,active:true});if(!ref)throw new BadRequestException('Tanım bulunamadı. Listeyi yenileyin.');const d=JSON.parse(ref.dataJson),detail=input.kind==='detail'?d.localDetails?.find((v:any)=>guid(v.id)===guid(input.detailId)):null;
 const spec=input.kind==='detail'?{table:'URETIM_OPERASYON_DETAYLARI',no:'135',prefix:'Opd',code:'Opd_OpKodu'}:referenceTables[input.kind];
 const where=input.kind==='detail'?`Opd_OpKodu=${sqlText(input.code)} AND (Opd_Guid=${sqlText(input.detailId!)} OR Opd_ExternalProgramId=${sqlText('MCI-'+input.detailId)})`:`${spec.code}=${sqlText(input.code)}`;
 const remote=await c.read(`SELECT * FROM dbo.${spec.table} WHERE ${where}`);if(remote.length>1)throw new ConflictException('Mikro kaydı tekil değil; silme yapılamaz.');if(input.kind==='detail'&&!detail&&!remote.length)throw new BadRequestException('Operasyon detayı bulunamadı.');
 const refs=await m.find(ProductionReference,{where:{active:true}}),routes=[...await m.find(ProductionRoute),...await m.find(ProductionTemplate)];const uses=localReferenceUses(input,refs,routes);const q=sqlText(input.code),checks:{label:string;table:string;where:string}[]=[];
 if(input.kind==='operation')checks.push({label:'Mikro operasyon detayları',table:'URETIM_OPERASYON_DETAYLARI',where:`Opd_iptal=0 AND Opd_OpKodu=${q}`});
 if(['operation','detail'].includes(input.kind))checks.push({label:'Mikro ürün rotası',table:'URUN_ROTALARI',where:`URt_iptal=0 AND URt_OpKod=${q}`},{label:'Mikro iş emri rotası',table:'URETIM_ROTA_PLANLARI',where:`RtP_iptal=0 AND RtP_OperasyonKodu=${q}`},{label:'Mikro operasyon tamamlama fişi',table:'URETIM_OPERASYON_HAREKETLERI',where:`OpT_iptal=0 AND OpT_OperasyonKodu=${q}`});
 if(input.kind==='center'||input.kind==='group'){const type=input.kind==='center'?0:1;checks.push({label:'Mikro operasyon detayı',table:'URETIM_OPERASYON_DETAYLARI',where:`Opd_iptal=0 AND Opd_ismerkezi_tipi=${type} AND Opd_IsmerkeziorGrupKod=${q}`},{label:'Mikro ürün rotası',table:'URUN_ROTALARI',where:`URt_iptal=0 AND URt_ismerkezi_tipi=${type} AND URt_IsmerkeziveyaGrupKod=${q}`});if(input.kind==='center')checks.push({label:'Mikro iş emri rotası',table:'URETIM_ROTA_PLANLARI',where:`RtP_iptal=0 AND RtP_PlanlananIsMerkezi=${q}`},{label:'Mikro tamamlama fişi',table:'URETIM_OPERASYON_HAREKETLERI',where:`OpT_iptal=0 AND OpT_ismerkezi=${q}`});else checks.push({label:'Mikro iş merkezi grup üyeliği',table:'IS_MERKEZLERI',where:`IsM_iptal=0 AND (${[1,2,3,4,5].map(n=>`IsM_GrupKodu${n}=${q}`).join(' OR ')})`});}
 if(input.kind==='machine')checks.push({label:'Mikro iş merkezi makine bağlantısı',table:'IS_MERKEZLERI',where:`IsM_iptal=0 AND IsM_MakinaKodu=${q}`});
 if(input.kind==='machinegroup')checks.push({label:'Mikro makine grup üyeliği',table:'MAKINALAR',where:`mak_iptal=0 AND mak_grup_kod=${q}`});
 for(const check of checks)if((await c.read(`SELECT TOP (1) 1 AS used FROM dbo.${check.table} WHERE ${check.where}`)).length)uses.push(check.label);
 return {ref,detail,remote:remote[0]??null,spec,where,uses:[...new Set(uses)],name:detail?.label??remote[0]?.Opd_special1??ref.name};
 }
 async preview(input:ReferenceDeleteInput,role:string){this.planner(role);for(const [id,t] of this.tickets)if(t.expires<Date.now())this.tickets.delete(id);if(this.tickets.size>=100)throw new ConflictException('Çok sayıda açık onay var; daha sonra deneyin.');return this.mikro.transferSession(role,undefined,async c=>{const s=await this.snapshot(this.data.manager,c,input);const token=randomUUID();if(!s.uses.length)this.tickets.set(token,{input,hash:fingerprint(s),expires:Date.now()+300000});return {token:s.uses.length?null:token,...input,name:s.name,blocked:s.uses.length>0,uses:s.uses,scope:s.remote?'Seçili Mikro firması ve uygulama':'Yalnız uygulama',message:s.uses.length?'Kullanılan tanım silinemez. Önce aşağıdaki bağlantıları kontrol edin.':'Silme kalıcıdır. Devam etmek için onaylayın.'};});}
 async confirm(token:string,role:string){this.planner(role);const t=this.tickets.get(token);if(!t||t.busy||t.expires<Date.now())throw new ConflictException('Silme onayı geçersiz veya süresi doldu. Yeniden kontrol edin.');t.busy=true;
 try{return await this.mikro.transferSession(role,undefined,async c=>this.data.transaction(async m=>{await m.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;IF @r<0 THROW 51000,'Kayıt işlemi sürüyor',1;");const s=await this.snapshot(m,c,t.input);if(s.uses.length||fingerprint(s)!==t.hash)throw new ConflictException('Tanım veya kullanım durumu değişti. Yeniden silme kontrolü yapın.');
 if(s.remote&&!s.remote[s.spec.prefix+'_iptal']){const key=s.spec.prefix+'_Guid';if(!s.remote[key])throw new ConflictException('Mikro kayıt kimliği bulunamadı.');let failure:unknown;try{await c.call('KayitKaydetV2',{Tablo:[{No:s.spec.no,KayitTipi:'2'}],Kayit:[{[key]:s.remote[key]}]})}catch(e){failure=e;}const after=await c.read(`SELECT * FROM dbo.${s.spec.table} WHERE ${key}=${sqlText(String(s.remote[key]))}`);if(after.some(r=>!r[s.spec.prefix+'_iptal'])){if(failure)throw failure;throw new ConflictException('Mikro silme işlemi doğrulanamadı; yerel kayıt korundu.');}}
 const before={...s.ref};const data=JSON.parse(s.ref.dataJson);if(t.input.kind==='detail'){data.localDetails=(data.localDetails??[]).filter((v:any)=>guid(v.id)!==guid(t.input.detailId));s.ref.dataJson=JSON.stringify(data);await m.save(s.ref);}else await m.delete(ProductionReference,{id:s.ref.id});
 await m.insert(ChangeEntity,{id:randomUUID(),productId:null,role:'planlama',action:'PRODUCTION_REFERENCE_DELETED',detailsJson:JSON.stringify({input:t.input,before,detail:s.detail,remote:s.remote,firmCode:c.firmCode}),createdAt:new Date()});return {ok:true,message:'Tanım silindi; Mikro sonucu doğrulandı.'};}));}finally{this.tickets.delete(token)}
 }
}
