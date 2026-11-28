import assert from 'node:assert/strict';
import {buildRawPlan,applyRawPlan} from './mikro-raw-import-model.mjs';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const requireApi=createRequire(resolve('apps/api/package.json'));
requireApi('dotenv').config({path:resolve('.env'),quiet:true});
process.env.DB_NAME='MciProductTest';
process.argv.push('migration:test');
const {default:migration,databaseOptions}=await import('../apps/api/dist/database.js');
const {ProductService}=await import('../apps/api/dist/product.service.js');
const {ProductionService}=await import('../apps/api/dist/production.service.js');
const {ProductionCard,ProductionLink,ProductionRecipe,ProductionRecipeLine,ProductionRoute}=await import('../apps/api/dist/production.entities.js');
const {ProductEntity,SchemeEntity,BatchEntity}=await import('../apps/api/dist/entities.js');
const {DataSource}=requireApi('typeorm');
const app=new DataSource({...databaseOptions,username:process.env.DB_USER,password:process.env.DB_PASSWORD});
const {ProductionConsumable}=await import('../apps/api/dist/production-consumable.entity.js');
const {ProductionFieldConsumable}=await import('../apps/api/dist/field-consumable.entity.js');
let fixtureOwned=false;let baseline=[];const ownedExternalIds=[];const ownedConsumables=[];const ownedFieldRows=[];
const run=async(label,fn)=>{await fn();console.log(`PASS ${label}`)};
try {
  await migration.initialize();
  const owner=await migration.query("SELECT CONVERT(nvarchar(4000),value) AS owner FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'");
  assert.equal(owner[0]?.owner,process.cwd(),'Test DB workspace kimligi eslesmiyor; veri degistirilmedi.');
  assert.equal(migration.options.database,'MciProductTest');
  await migration.runMigrations();
  assert.equal(await migration.manager.count(ProductEntity),0,'Test DB bos degil. Mevcut test verisi otomatik silinmez.');
  baseline=(await migration.manager.find(SchemeEntity)).map(s=>({id:s.id,active:s.active}));
  fixtureOwned=true;
  await app.initialize();
  const service=new ProductService(app);
  const schemes=await service.schemes();
  const s=schemes.find(s=>s.config.threadSystem==='M'&&s.active);
  const base={schemeId:s.id,kind:'standard',selections:{series:['6'],flute:['6'],coating:['0'],form:['2'],blank:['1'],tolerance:['04']},diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
  let first,second,special;
  const firstRequest=randomUUID();
  await run('SQL migration ve bos pilotten ayri test veritabani',async()=>assert.ok((await service.health()).edition.includes('Express')));
  await run('Eszamanli ayni urun: yalniz bir islem basarili',async()=>{
    const results=await Promise.allSettled([service.create([base],firstRequest,'planlama'),service.create([base],randomUUID(),'planlama')]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);
    first=results.find(r=>r.status==='fulfilled').value.items[0];assert.equal(first.code,'180667021040012');assert.match(first.shortCode,/^[1-9][0-9]{3}$/);
  });
  await run('Mevcut urun uyarisinda hicbir yeni satir kaydedilmez',async()=>{
    const before=await app.manager.count(ProductEntity);
    await assert.rejects(()=>service.create([{...base,diameters:['M12','M14']}],randomUUID(),'planlama'),e=>e.getStatus()===409);
    assert.equal(await app.manager.count(ProductEntity),before);
  });
  await run('Aynı aile, farkli cap: ortak kisa kod',async()=>{
    second=(await service.create([{...base,diameters:['M14']}],randomUUID(),'planlama')).items[0];
    assert.equal(second.shortCode,first.shortCode);assert.equal(second.orderCode,`${first.shortCode} 14.000`);
  });
  await run('Farkli DIN ailesi farkli kisa kod kullanir',async()=>{
    const p=(await service.create([{...base,selections:{...base.selections,blank:['2']}}],randomUUID(),'planlama')).items[0];
    assert.notEqual(p.articleCode,first.articleCode);assert.notEqual(p.shortCode,first.shortCode);
  });
  await run('Standart/ozel teknik kimlikleri ayri, ozel article uretmez',async()=>{
    special=(await service.create([{...base,kind:'special',cooling:'ICA',customerName:'Örnek Müşteri'}],randomUUID(),'planlama')).items[0];
    assert.match(special.code,/^[1-9][0-9]{4}-ICA$/);assert.equal(special.articleCode,null);assert.equal(special.shortCode,null);assert.equal(special.orderCode,null);
  });
  await run('Ozel musteri zorunlu ve kalici; sol dis ICAR-L eki, yon duzeltmesi',async()=>{
    await assert.rejects(()=>service.create([{...base,kind:'special',cooling:'ICAR',direction:'LEFT'}],randomUUID(),'planlama'),e=>e.getStatus()===400);
    const item=(await service.create([{...base,kind:'special',cooling:'ICAR',direction:'LEFT',customerName:'  Test Sanayi  '}],randomUUID(),'planlama')).items[0];
    assert.equal(item.customerName,'Test Sanayi');assert.match(item.code,/^[1-9][0-9]{4}-ICAR-L$/);assert.match(item.nameTr,/Sol Diş/);
    const changed=await service.update(item.id,item.revision,{customerName:'Güncel Müşteri'},'planlama');assert.equal(changed.code,item.code);assert.equal(changed.customerName,'Güncel Müşteri');
    assert.equal((await service.list({q:'Güncel Müşteri'})).total,1);
    await assert.rejects(()=>service.update(changed.id,changed.revision,{customerName:'Yetkisiz'},'arge'),e=>e.getStatus()===403);
    const left=(await service.create([{...base,direction:'LEFT',cooling:'ICAR'}],randomUUID(),'planlama')).items[0];assert.equal(left.code,'180667021040012-ICAR-L');
    const right=await service.update(left.id,left.revision,{features:{...left.features,direction:'RIGHT'}},'planlama');assert.equal(right.code,'180667021040012-ICAR');assert.match(right.nameTr,/Sağ Diş/);assert.equal((await service.list({q:left.code})).total,0);
  });
  await run('Ar-Ge yalniz olculeri gunceller; eszamanli revision korunur',async()=>{
    const changed=await service.update(first.id,first.revision,{technical:{L1:100}},'arge');assert.equal(changed.technical.L1,100);assert.equal(changed.missing.length,6);
    await assert.rejects(()=>service.update(first.id,first.revision,{technical:{L1:110}},'arge'),e=>e.getStatus()===409);first=changed;
    await assert.rejects(()=>service.update(first.id,first.revision,{active:false},'arge'),e=>e.getStatus()===403);
    await assert.rejects(()=>service.update(first.id,first.revision,{technical:{P:1.75}},'planlama'),e=>e.getStatus()===403);
    await assert.rejects(()=>service.create([base],randomUUID(),'planlama'),e=>e.getStatus()===409);
  });
  await run('Kod duzeltmesinden sonra eski kodla arama sonuc vermez',async()=>{
    const old=first.code;first=await service.update(first.id,first.revision,{baseCode:'180667021040099'},'planlama');
    assert.equal((await service.list({q:old})).items.some(p=>p.id===first.id),false);assert.equal((await service.list({q:first.code})).total,1);
    const detail=await service.detail(first.id);assert.ok(detail.history.some(h=>h.action==='PRODUCT_UPDATED'));
  });
  await run('Pasif/aktif ayni urun; pasif kod yeni urune dagitilmaz',async()=>{
    first=await service.update(first.id,first.revision,{active:false},'planlama');assert.equal(first.active,false);
    await assert.rejects(()=>service.create([base],randomUUID(),'planlama'),e=>e.getStatus()===409);
    first=await service.update(first.id,first.revision,{active:true},'planlama');assert.equal(first.active,true);
  });
  await run('SQL UUID buyuk/kucuk harf farki ayni urunu mukerrer saymaz',async()=>{
    first=await service.update(first.id.toUpperCase(),first.revision,{features:first.features},'planlama');
    assert.equal(first.baseCode,'180667021040099');
    assert.equal((await service.list({q:first.code})).items[0].id,first.id);
    const p=await service.preview([{...base,schemeId:s.id.toUpperCase()}],'planlama');assert.equal(p.blocked,true);
  });
  await run('Idempotency ayni istegi ikinci kez olusturmaz',async()=>{
    const request=randomUUID();const group={...base,diameters:['M16']};const a=await service.create([group],request,'planlama');const b=await service.create([group],request,'planlama');assert.equal(a.items[0].id,b.items[0].id);
  });
  await run('C/E Helix-Straight, B Gun Point, C Former: 56 uyumlu urun',async()=>{
    const group={...base,selections:{...base.selections,flute:['4','5','6','7','8'],form:['2','3','5'],coating:['0','1'],tolerance:['04','08']},diameters:['M20','M22']};
    const preview=await service.preview([group],'planlama');assert.equal(preview.total,56);assert.equal(preview.blocked,false);
    const result=await service.create([group],randomUUID(),'planlama');assert.equal(result.total,56);
    const allowed={'4':['3','5'],'5':['3','5'],'6':['2'],'7':['3'],'8':['3']};
    for(const p of result.items)assert.ok(allowed[p.features.flute].includes(p.features.form));
    const wrong={...base,selections:{...base.selections,flute:['8'],form:['5']},diameters:['M24']};
    const before=await app.manager.count(ProductEntity);
    await assert.rejects(()=>service.create([wrong],randomUUID(),'planlama'),e=>e.getStatus()===400);
    assert.equal(await app.manager.count(ProductEntity),before);
  });
  await run('Yeni algoritma eski urunu degistirmez ve mukerrerligi asamaz',async()=>{
    const config=structuredClone(s.config);config.name+=' test v2';const v2=await service.saveScheme(config,'planlama',s.groupId);await service.activateScheme(v2.id,'planlama');
    assert.equal((await service.detail(first.id)).product.schemeVersion,s.version);
    await assert.rejects(()=>service.create([{...base,schemeId:v2.id}],randomUUID(),'planlama'),e=>e.getStatus()===409);
    await assert.rejects(()=>service.activateScheme(v2.id,'arge'),e=>e.getStatus()===403);
  });
  await run('MF cap-hatve ciftleri SQL kaydinda da yalniz secilen urunleri uretir',async()=>{
    const mf=(await service.schemes()).find(s=>s.active&&s.config.threadSystem==='MF');
    const group={...base,schemeId:mf.id,selections:{series:['7'],flute:['6'],coating:['0'],form:['2'],blank:['3'],tolerance:['08'],pitch:['01','02','03','05']},diameters:['M06','M14'],diameterPitches:[{diameter:'M06',pitch:'01'},{diameter:'M06',pitch:'02'},{diameter:'M14',pitch:'03'},{diameter:'M14',pitch:'05'}]};
    const result=await service.create([group],randomUUID(),'planlama');assert.equal(result.total,4);
    assert.deepEqual(result.items.map(p=>p.size),['M06x0.50','M06x0.75','M14x1.00','M14x1.50']);
    await assert.rejects(()=>service.create([group],randomUUID(),'planlama'),e=>e.getStatus()===409);
  });
  await run('Silme: Planlama/revision kontrolu, audit ve eski istek onbellegi temizligi',async()=>{
    const active=(await service.schemes()).find(x=>x.active&&x.config.threadSystem==='M');const request=randomUUID();
    const group={...base,schemeId:active.id,diameters:['M26']};
    const item=(await service.create([group],request,'planlama')).items[0];
    await assert.rejects(()=>service.remove(item.id,item.revision,'arge'),e=>e.getStatus()===403);
    await assert.rejects(()=>service.remove(item.id,item.revision+1,'planlama'),e=>e.getStatus()===409);
    assert.equal((await service.remove(item.id,item.revision,'planlama')).ok,true);
    await assert.rejects(()=>service.detail(item.id),e=>e.getStatus()===404);
    assert.equal((await service.list({q:item.code})).total,0);
    const audit=await app.query("SELECT COUNT(*) AS total FROM [ChangeLog] WHERE [action]='PRODUCT_DELETED' AND JSON_VALUE([detailsJson],'$.code')=@0",[item.code]);assert.equal(audit[0].total,1);
    const recreated=(await service.create([group],request,'planlama')).items[0];assert.notEqual(recreated.id,item.id);
  });
  await run('Uretim zinciri: ortak Blank/yari mamul, elle kg, Mikro salt okunur paket',async()=>{
    const production=new ProductionService(app);
    const refs=await production.references();assert.equal(refs.operations.length,11);assert.equal(refs.workCenters.length,53);assert.equal(refs.groups.length,17);assert.ok(refs.workCenters.find(c=>c.code==='BT-01').groups.includes('BK01'));
    const active=(await service.schemes()).find(x=>x.active&&x.config.threadSystem==='M');
    const group={...base,schemeId:active.id,selections:{series:['7'],flute:['4'],coating:['0','1'],form:['3'],blank:['1'],tolerance:['08']},diameters:['M03']};
    const finished=(await service.create([group],randomUUID(),'planlama')).items;
    assert.deepEqual(finished.map(p=>p.code).sort(),['180747031080003','180747131080003']);
    const ids=finished.map(p=>p.id);const preview=await production.preview(ids);
    assert.equal(preview.blocked,false);
    for(const row of preview.items){assert.equal(row.blank.code,'HL-BL-HSS-M03-D376');assert.equal(row.semi.code,'7470-31080003');}
    const revisions=Object.fromEntries(preview.items.map(p=>[p.productId,p.productRevision]));
    await assert.rejects(()=>production.create(ids,preview.ruleVersion,revisions,'arge'),e=>e.getStatus()===403);
    await assert.rejects(()=>production.create(ids,preview.ruleVersion,{...revisions,[ids[0]]:999},'planlama'),e=>e.getStatus()===409);
    const created=await production.create(ids,preview.ruleVersion,revisions,'planlama');assert.equal(created.createdCards,2);assert.equal(created.newLinks,2);
    const repeated=await production.create(ids,preview.ruleVersion,revisions,'planlama');assert.equal(repeated.createdCards,0);assert.equal(repeated.alreadyLinked,2);
    const incomplete=await production.transferPlan(ids);assert.equal(incomplete.ready,false);assert.match(incomplete.errors.join(' '),/tüketim reçetesi eksik/);
    const cards=await production.cards('all','');const blank=cards.items.find(c=>c.stage==='blank');const semi=cards.items.find(c=>c.stage==='semi');
    const raw=await production.addRaw({code:'TEST-HSS-M03',nameTr:'Test HSS-E çubuk',material:'HSS'},'planlama');
    const wrong=await production.addRaw({code:'TEST-PM-M03',nameTr:'Test PM çubuk',material:'PM'},'planlama');
    await assert.rejects(()=>production.addRaw({code:finished[0].code,nameTr:'Çakışma',material:'HSS'},'planlama'),e=>e.getStatus()===409);
    await assert.rejects(()=>production.blankRecipe({blankId:blank.id,rawId:semi.id,kg:0.00123,revision:0},'planlama'),e=>e.getStatus()===400);
    const recipe=await production.blankRecipe({blankId:blank.id,rawId:raw.id,kg:0.00123,revision:0},'planlama');
    assert.equal(recipe.revision,1);
    await assert.rejects(()=>production.blankRecipe({blankId:blank.id,rawId:raw.id,kg:0.002,revision:0},'planlama'),e=>e.getStatus()===409);
    const plan=await production.transferPlan(ids);assert.equal(plan.ready,true,plan.errors.join('; '));assert.equal(plan.connected,false);
    const scoped=await production.productRecipe(ids[0]);assert.equal(scoped.items.length,1);assert.equal(scoped.items[0].productId,ids[0].toLowerCase());assert.equal(scoped.rawCard.code,raw.code);assert.equal(Number(scoped.blankRecipe.quantity),0.00123);assert.equal(scoped.sharedProducts,2);
    await assert.rejects(()=>production.productRecipe(randomUUID()),e=>e.getStatus()===404);
    const blankRoute=await production.route(ids[0],'blank');assert.equal(blankRoute.revision,0);assert.equal(blankRoute.sharedProducts,2);assert.equal(blankRoute.steps.length,0);
    const cut={operationCode:'K',description:'Blank işleme',workCenterType:'center',workCenterCode:'BT-01',setupSeconds:60,runSeconds:10};
    await assert.rejects(()=>production.saveRoute({...blankRoute,steps:[cut]},'arge'),e=>e.getStatus()===403);
    await assert.rejects(()=>production.saveRoute({...blankRoute,targetId:randomUUID(),steps:[cut]},'planlama'),e=>e.getStatus()===409);
    await assert.rejects(()=>production.saveRoute({...blankRoute,productRevision:9999,steps:[cut]},'planlama'),e=>e.getStatus()===409);
    await assert.rejects(()=>production.saveRoute({...blankRoute,steps:[{...cut,operationCode:'UNKNOWN'}]},'planlama'),e=>e.getStatus()===400);
    await assert.rejects(()=>production.saveRoute({...blankRoute,steps:[{...cut,workCenterType:'group'}]},'planlama'),e=>e.getStatus()===400);
    await assert.rejects(()=>production.saveRoute({...blankRoute,steps:[{...cut,workCenterCode:'UNKNOWN'}]},'planlama'),e=>e.getStatus()===400);
    const savedBlank=await production.saveRoute({...blankRoute,steps:[cut]},'planlama');assert.equal(savedBlank.revision,1);
    const legacyStep={...cut};delete legacyStep.workCenterType;
    await app.manager.update(ProductionRoute,{outputCardId:blank.id},{stepsJson:JSON.stringify([legacyStep])});
    assert.equal((await production.route(ids[0],'blank')).steps[0].workCenterType,'center','Eski rota tipi yazılmadan merkez olarak okunur');
    assert.deepEqual((await production.route(ids[1],'blank')).steps,[cut]);
    const semiRoute=await production.route(ids[0],'semi');const channel={...cut,operationCode:'FG',description:'Kanal',workCenterType:'group',workCenterCode:'J',runSeconds:20};const thread={...cut,operationCode:'TG',description:'Diş',workCenterType:'group',workCenterCode:'T',runSeconds:30};
    await production.saveRoute({...semiRoute,steps:[channel,thread]},'planlama');
    const library=await production.routeLibrary(semi.code,1);assert.equal(library.total,1);assert.equal(library.items[0].code,semi.code);assert.deepEqual(library.items[0].steps,[channel,thread]);
    assert.equal((await production.routeLibrary('%_[]',1)).total,0,'Arama joker karakterleri literal olmalı');
    const name=(await production.productRecipe(ids[0])).items[0].semi.nameTr;assert.ok(name.includes('Kör Delik'));assert.ok(name.includes('Sağ Diş'));assert.ok(name.includes('Form C'));
    const copyTarget=await production.route(ids[1],'finished');await production.saveRoute({...copyTarget,steps:library.items[0].steps},'planlama');
    const copied=await production.route(ids[1],'finished');await production.saveRoute({...copied,steps:[{...copied.steps[0],runSeconds:99}]},'planlama');
    assert.deepEqual((await production.route(ids[0],'semi')).steps,[channel,thread],'Kopya değişikliği kaynak yarı mamul rotasını değiştirmez');
    await production.saveRoute({...await production.route(ids[1],'finished'),steps:[]},'planlama');
    const sharedSemi=await production.route(ids[1],'semi');assert.equal(sharedSemi.sharedProducts,2);assert.deepEqual(sharedSemi.steps,[channel,thread]);
    await production.saveRoute({...sharedSemi,steps:[thread,channel]},'planlama');
    await assert.rejects(()=>production.saveRoute({...sharedSemi,steps:[channel]},'planlama'),e=>e.getStatus()===409);
    const finishedRoute=await production.route(ids[0],'finished');assert.deepEqual(finishedRoute.steps,[]);assert.equal(finishedRoute.sharedProducts,1);
    await production.saveRoute({...finishedRoute,steps:[{...cut,operationCode:'M',description:'Markalama',workCenterCode:'LM-01'}]},'planlama');
    assert.deepEqual((await production.route(ids[1],'finished')).steps,[]);
    const bfSteps=(await production.route(ids[0],'finished')).steps;
    const tinRoute=await production.route(ids[1],'finished');assert.notEqual(tinRoute.targetId,finishedRoute.targetId);
    await assert.rejects(()=>production.saveRoute({...tinRoute,targetId:finishedRoute.targetId,steps:bfSteps},'planlama'),e=>e.getStatus()===409);
    const tinStep={...bfSteps[0],workCenterCode:'LM-02',runSeconds:17};
    const savedTin=await production.saveRoute({...tinRoute,steps:[tinStep]},'planlama');
    assert.deepEqual((await production.route(ids[0],'finished')).steps,bfSteps,'Farklı mamul rotası değişmez');
    assert.deepEqual((await production.route(ids[1],'finished')).steps,[tinStep]);
    await assert.rejects(()=>production.saveRoute({...finishedRoute,steps:bfSteps},'planlama'),e=>e.getStatus()===409);
    await production.saveRoute({...savedTin,steps:[]},'planlama');
    assert.deepEqual((await production.route(ids[0],'finished')).steps,bfSteps);
    await production.saveRoute({...await production.route(ids[1],'finished'),steps:[tinStep]},'planlama');
    const routedPlan=await production.transferPlan(ids);assert.equal(routedPlan.ready,true);assert.equal(routedPlan.routeDrafts.length,4);assert.equal(routedPlan.routeRequestDraft.Mikro.evraklar.length,4);assert.equal(routedPlan.routeMappingVerified,false);
    const semiDoc=routedPlan.routeRequestDraft.Mikro.evraklar.find(d=>d.satirlar[0].URt_RotaUrunKodu===semi.code);assert.deepEqual(semiDoc.satirlar.map(r=>r.URt_OpKod),['TG','FG']);assert.deepEqual(semiDoc.satirlar.map(r=>r.URt_ID),[1,2]);assert.equal('URt_SabitHazirlikSuresi'in semiDoc.satirlar[0],false);assert.ok(semiDoc.satirlar.every(r=>r.URt_ismerkezi_tipi===1));
    assert.equal(plan.stockRequest.Mikro.stoklar.length,5);
    const rows=plan.recipeRequest.Mikro.evraklar.flatMap(r=>r.satirlar);assert.equal(rows.length,4);
    assert.equal(rows[0].rec_tuketim_kod,raw.code);assert.equal(rows[0].rec_tuketim_miktar,0.00123);
    assert.ok(rows.slice(1).every(r=>r.rec_tuketim_miktar===1));assert.equal(rows.filter(r=>r.rec_tuketim_kod===semi.code).length,2);
    const previous=await production.rules();const next=await production.saveRules(previous.config,previous.version,'planlama');assert.equal(next.version,previous.version+1);
    await assert.rejects(()=>production.create(ids,previous.version,revisions,'planlama'),e=>e.getStatus()===409);
    assert.equal((await production.preview(ids)).items[0].ruleVersion,previous.version);
    const changed=await service.update(finished[0].id,finished[0].revision,{features:{...finished[0].features,direction:'LEFT'}},'planlama');
    assert.equal(changed.productionNeedsReview,true);assert.equal(await app.manager.count(ProductionLink),1);
    assert.equal(await app.manager.count(ProductionRoute,{where:{outputProductId:finished[0].id}}),0,'Değişen mamulün rotası kaldırılır');
    assert.equal(await app.manager.count(ProductionRoute,{where:{outputCardId:blank.id}}),1,'Ortak Blank rotası korunur');
    assert.equal(await app.manager.count(ProductionRoute,{where:{outputCardId:semi.id}}),1,'Ortak yarı mamul rotası korunur');
    assert.equal((await production.transferPlan([changed.id])).ready,false);
    const again=await production.preview([changed.id]);assert.equal(again.items[0].semi.code,'7470-31080003-L');
    await production.create([changed.id],again.ruleVersion,{[changed.id]:changed.revision},'planlama');
    assert.equal((await service.detail(changed.id)).product.productionNeedsReview,false);
    const deleteRoute=await production.route(changed.id,'finished');await production.saveRoute({...deleteRoute,steps:[cut]},'planlama');
    const current=(await service.detail(changed.id)).product;await service.remove(current.id,current.revision,'planlama');
    assert.equal(await app.manager.count(ProductionLink),1);assert.equal(await app.manager.count(ProductionCard),5);
    assert.equal(await app.manager.count(ProductionRecipe,{where:{outputProductId:current.id}}),0);
    assert.equal(await app.manager.count(ProductionRoute,{where:{outputProductId:current.id}}),0);
    await assert.rejects(()=>production.transferPlan([randomUUID()]),e=>e.getStatus()===404);
  });
  await run('Ham madde test aktarimi: tekrar kayit yok, esleme Blank bazinda',async()=>{
    const production=new ProductionService(app);
    const fixture={database:'MikroDesktop_SBACNC_TEST',at:'2026-11-08T00:00:00Z',rows:[{code:'TEST-RAW-SOURCE-1',name:'Test kaynak çubuk 1',unit:'KİLOGRAM',stockType:11,inactive:false,cancelled:false},{code:'TEST-RAW-SOURCE-2',name:'Test kaynak çubuk 2',unit:'KİLOGRAM',stockType:11,inactive:false,cancelled:false}]};
    const plan=buildRawPlan(fixture);const beforeRecipes=await app.manager.find(ProductionRecipe);const beforeCards=await app.manager.count(ProductionCard);
    const first=await app.transaction(m=>applyRawPlan(m,plan));assert.equal(first.created,2);assert.equal(await app.manager.count(ProductionCard),beforeCards+2);assert.deepEqual(await app.manager.find(ProductionRecipe),beforeRecipes);
    const repeat=await app.transaction(m=>applyRawPlan(m,plan));assert.equal(repeat.created,0);assert.equal(repeat.skipped,2);
    const cards=await production.cards('raw','TEST-RAW-SOURCE');assert.equal(cards.total,2);assert.ok(cards.items.every(c=>c.material==='RAW'&&c.unit==='KG'&&c.data.source.unit==='KİLOGRAM'));
    const link=await app.manager.findOneByOrFail(ProductionLink,{});const blank=await app.manager.findOneByOrFail(ProductionCard,{id:link.blankId});const old=await app.manager.findOneBy(ProductionRecipe,{outputCardId:blank.id});
    const recipe=await production.blankRecipe({blankId:blank.id,rawId:cards.items[0].id,kg:0.02,revision:old.revision},'planlama');assert.equal(Number(recipe.quantity),0.02);assert.equal(recipe.componentId.toLowerCase(),cards.items[0].id);
    const incompatibleLabel=await production.addRaw({code:'TEST-RAW-OLD-LABEL',nameTr:'Etiketli deneme',material:blank.material==='HSS'?'PM':'HSS'},'planlama');
    const selected=await production.blankRecipe({blankId:blank.id,rawId:incompatibleLabel.id,kg:0.03,revision:recipe.revision},'planlama');assert.equal(Number(selected.quantity),0.03);
    const conflict=buildRawPlan({...fixture,rows:[{...fixture.rows[0],code:incompatibleLabel.code}]});await assert.rejects(()=>app.transaction(m=>applyRawPlan(m,conflict)));assert.equal((await app.manager.findOneByOrFail(ProductionCard,{id:incompatibleLabel.id})).nameTr,'Etiketli deneme');
    assert.throws(()=>buildRawPlan({...fixture,rows:[{...fixture.rows[0],unit:'ADET'}]}));
    const manual=await production.addRaw({code:'TEST-RAW-NO-MAP',nameTr:'Genel ham madde'},'planlama');assert.equal(manual.material,'RAW');
  });
  await run('Ortak sablon kaldirildi: farkli yari mamul rotalari bagimsiz',async()=>{
 const production=new ProductionService(app);const active=(await service.schemes()).find(x=>x.active&&x.config.threadSystem==='M');
 const group={schemeId:active.id,kind:'standard',selections:{series:['6'],flute:['4'],coating:['0'],form:['3'],blank:['2'],tolerance:['08','18']},diameters:['M10'],cooling:'EXTERNAL',direction:'RIGHT'};
 const products=(await service.create([group],randomUUID(),'planlama')).items;const preview=await production.preview(products.map(p=>p.id));await production.create(products.map(p=>p.id),preview.ruleVersion,Object.fromEntries(products.map(p=>[p.id,p.revision])),'planlama');
 const one=await production.route(products[0].id,'semi'),two=await production.route(products[1].id,'semi');assert.notEqual(one.targetId,two.targetId);assert.equal('sharing' in one,false);
 const step={operationCode:'FG',description:'Kanal',workCenterType:'group',workCenterCode:'J',setupSeconds:60,runSeconds:10};
 const saved=await production.saveRoute({...one,steps:[step]},'planlama');assert.deepEqual((await production.route(products[1].id,'semi')).steps,[]);
 const other=await production.saveRoute({...two,steps:[{...step,runSeconds:25}]},'planlama');await production.saveRoute({...saved,steps:[{...step,runSeconds:40}]},'planlama');assert.equal((await production.route(products[1].id,'semi')).steps[0].runSeconds,25);
 await production.saveRoute({...other,steps:[]},'planlama');assert.equal((await production.route(products[0].id,'semi')).steps[0].runSeconds,40);
 assert.equal((await app.query('SELECT COUNT(*) AS total FROM ProductionTemplate'))[0].total,0);
  });
  await run('Coklu Blank recetesi: birlikte tuketim, alternatifler, revizyon ve aktarim',async()=>{
    const production=new ProductionService(app);const link=await app.manager.findOneByOrFail(ProductionLink,{});
    const cards=[];for(let i=0;i<4;i++)cards.push(await production.addRaw({code:'TEST-MULTI-'+i,nameTr:'Çoklu ham madde '+i},'planlama'));
    const old=await app.manager.findOneBy(ProductionRecipe,{outputCardId:link.blankId});
    const lines=cards.map((c,i)=>({rawId:c.id,kg:[0.1,0.02,0.03,0.04][i],alternativeGroup:i<2?0:1,preferred:i===2}));
    const input={blankId:link.blankId,revision:old?.revision??0,lines};
    await assert.rejects(()=>production.blankRecipeLines(input,'arge'),e=>e.getStatus()===403);
    const saved=await production.blankRecipeLines(input,'planlama');assert.equal(saved.revision,input.revision+1);
    const stored=await app.manager.find(ProductionRecipeLine,{where:{recipeId:saved.id},order:{position:'ASC'}});assert.equal(stored.length,4);assert.deepEqual(stored.map(l=>Number(l.quantity)),[0.1,0.02,0.03,0.04]);
    const scoped=await production.productRecipe(link.productId);assert.equal(scoped.blankRecipeLines.length,4);assert.ok(scoped.blankRecipeLines.every(l=>l.rawCard.code.startsWith('TEST-MULTI-')));
    await assert.rejects(()=>production.blankRecipeLines(input,'planlama'),e=>e.getStatus()===409);
    const current={...input,revision:saved.revision};
    for(const invalidLines of [[...lines,lines[0]],lines.map(l=>({...l,preferred:false})),lines.map(l=>({...l,preferred:l.alternativeGroup===1})),[{...lines[0],kg:0}]])await assert.rejects(()=>production.blankRecipeLines({...current,lines:invalidLines},'planlama'),e=>e.getStatus()===400);
    await assert.rejects(()=>production.blankRecipe({blankId:link.blankId,rawId:cards[0].id,kg:1,revision:saved.revision},'planlama'),e=>e.getStatus()===409);
    assert.equal((await app.manager.findOneByOrFail(ProductionRecipe,{id:saved.id})).revision,saved.revision);
    const plan=await production.transferPlan([link.productId]);const blank=await app.manager.findOneByOrFail(ProductionCard,{id:link.blankId});
    const rows=plan.recipeRequest.Mikro.evraklar.find(d=>d.satirlar[0].rec_anakod===blank.code).satirlar;
    assert.deepEqual(rows.map(r=>r.rec_tuketim_kod),cards.slice(0,3).map(c=>c.code));assert.deepEqual(rows.map(r=>r.rec_satirno),[0,1,2]);assert.deepEqual(rows.map(r=>r.rec_tuketim_miktar),[0.1,0.02,0.03]);
    assert.equal(plan.recipeAlternatives[0].options.length,2);assert.equal(plan.alternativeMappingVerified,false);assert.equal(plan.connected,false);assert.ok(plan.stockRequest.Mikro.stoklar.some(c=>c.sto_kod===cards[3].code));
    const changed=await production.blankRecipeLines({...current,lines:lines.map((l,i)=>({...l,preferred:i===3}))},'planlama');
    const next=await production.transferPlan([link.productId]);assert.deepEqual(next.recipeRequest.Mikro.evraklar.find(d=>d.satirlar[0].rec_anakod===blank.code).satirlar.map(r=>r.rec_tuketim_kod),[cards[0].code,cards[1].code,cards[3].code]);
    const siblings=await app.manager.find(ProductionLink,{where:{blankId:link.blankId}});for(const sibling of siblings){const result=await production.productRecipe(sibling.productId);assert.equal(result.blankRecipe.revision,changed.revision);assert.equal(result.blankRecipeLines.length,4);}
    assert.equal(await app.manager.count(ProductionRecipeLine,{where:{recipeId:saved.id}}),4);
  });
  await run('Operasyon sarfi: miktar/birim yeterli; eski kapasite alanlari API gorunumunden ayiklanir',async()=>{
 const production=new ProductionService(app);const link=await app.manager.findOneByOrFail(ProductionLink,{});const ids=[];
 for(const [i,unit,active]of [[0,'ADET',true],[1,'',true],[2,'ADET',false],[3,'KİLOGRAM',true]]){const id=randomUUID();ids.push(id);ownedConsumables.push(id);await app.manager.insert(ProductionConsumable,{id,sourceGuid:randomUUID(),code:'TEST-SARF-'+i,name:'Test sarf '+i,accountCode:'157.01.002',unitsJson:JSON.stringify([{index:1,name:unit,factor:1}]),active,sourceHash:'a'.repeat(64),importedAt:new Date()});}
 const use={consumableId:ids[0],quantity:1,unitIndex:1};const k={operationCode:'K',description:'Blank işleme',workCenterType:'group',workCenterCode:'K',setupSeconds:60,runSeconds:10,consumables:[use]};const ht={operationCode:'HT',description:'Isıl işlem',workCenterType:'group',workCenterCode:'BI01',setupSeconds:0,runSeconds:10};
 const initial=await production.route(link.productId,'blank');await assert.rejects(()=>production.saveRoute({...initial,steps:[k]},'arge'),e=>e.getStatus()===403);const saved=await production.saveRoute({...initial,steps:[k,ht]},'planlama');assert.deepEqual(saved.steps[0].consumables[0],use);assert.equal(saved.consumableItems[0].code,'TEST-SARF-0');
 for(const bad of [[use,use],[{...use,consumableId:ids[1]}],[{...use,consumableId:ids[2]}],[{...use,unitIndex:4}],[{...use,quantity:0}],[{...use,quantity:-1}]])await assert.rejects(()=>production.saveRoute({...saved,steps:[{...k,consumables:bad}]},'planlama'),e=>e.getStatus()===400);
 const oldSteps=[{...k,consumables:[{...use,basis:'output',basisQuantity:1000}]},ht];await app.manager.update(ProductionRoute,{outputCardId:link.blankId},{stepsJson:JSON.stringify(oldSteps)});const normalized=await production.route(link.productId,'blank');assert.deepEqual(normalized.steps[0].consumables[0],use);assert.equal(JSON.parse((await app.manager.findOneByOrFail(ProductionRoute,{outputCardId:link.blankId})).stepsJson)[0].consumables[0].basisQuantity,1000,'Okuma eski depolanan kaydi degistirmez');
 const oldFieldId=randomUUID();ownedFieldRows.push(oldFieldId);await app.manager.insert(ProductionFieldConsumable,{id:oldFieldId,workOrderNo:'TEST-OLD-FIELD',productId:link.productId,productCode:'HISTORICAL',productName:'Old record',stage:'blank',routeRevision:1,outputQuantity:2500,itemsJson:'[]',revision:1,createdAt:new Date(),updatedAt:new Date()});const history=await app.manager.findOneByOrFail(ProductionFieldConsumable,{id:oldFieldId});
 const reordered=await production.saveRoute({...normalized,steps:[ht,k]},'planlama');assert.equal(reordered.steps[0].consumables,undefined);assert.deepEqual(reordered.steps[1].consumables[0],use);const final=await production.saveRoute({...reordered,steps:[{...k,consumables:[{...use,quantity:0.25,consumableId:ids[3]}]},ht]},'planlama');assert.equal(final.steps[0].consumables[0].quantity,0.25);assert.equal(final.steps[0].consumables[0].basisQuantity,undefined);assert.deepEqual(await app.manager.findOneByOrFail(ProductionFieldConsumable,{id:oldFieldId}),history);
 });
 await run('Urun tanitim karti: kalici kayit, yetki, hedef ve eszamanli degisiklik korumasi',async()=>{
 const production=new ProductionService(app);const link=await app.manager.findOneByOrFail(ProductionLink,{});
 const before=await production.productRecipe(link.productId);const blank=before.productDefinitions.find(d=>d.stage==='blank');
 assert.equal(blank.mikroFields.uru_uretimsekli,1);const original=await app.manager.findOneByOrFail(ProductionCard,{id:link.blankId});const originalData=JSON.parse(original.dataJson);const routes=await app.manager.find(ProductionRoute);
 const input={productId:link.productId,stage:'blank',targetId:blank.targetId,revision:blank.revision,productionMode:0,productType:1,outsourcing:1};
 await assert.rejects(()=>production.saveProductDefinition(input,'arge'),e=>e.getStatus()===403);
 await assert.rejects(()=>production.saveProductDefinition({...input,targetId:randomUUID()},'planlama'),e=>e.getStatus()===409);
 await assert.rejects(()=>production.saveProductDefinition({...input,productionMode:99},'planlama'),e=>e.getStatus()===400);
 await assert.rejects(()=>production.saveProductDefinition({...input,productType:4},'planlama'),e=>e.getStatus()===400);
 await assert.rejects(()=>production.saveProductDefinition({...input,outsourcing:-1},'planlama'),e=>e.getStatus()===400);
 await production.saveProductDefinition(input,'planlama');
 const after=await production.productRecipe(link.productId);const changed=after.productDefinitions.find(d=>d.stage==='blank');assert.equal(changed.mikroFields.uru_uretimsekli,0);assert.equal(changed.revision,1);assert.equal(changed.code,blank.code);assert.equal(changed.name,blank.name);assert.equal(changed.mikroFields.uru_tip,1);assert.equal(changed.mikroFields.uru_fasonsekli,1);
 await assert.rejects(()=>production.saveProductDefinition(input,'planlama'),e=>e.getStatus()===409);
 const saved=JSON.parse((await app.manager.findOneByOrFail(ProductionCard,{id:link.blankId})).dataJson);delete saved.productDefinition;assert.deepEqual(saved,originalData);assert.deepEqual(await app.manager.find(ProductionRoute),routes);
 const finished=after.productDefinitions.find(d=>d.stage==='finished');await production.saveProductDefinition({productId:link.productId,stage:'finished',targetId:finished.targetId,revision:finished.revision,productionMode:1,productType:2,outsourcing:2},'planlama');
 assert.equal((await production.productRecipe(link.productId)).productDefinitions.find(d=>d.stage==='finished').mikroFields.uru_uretimsekli,1);
 });
 await run('Excel eksik olcu yukleme: onizleme, bos alanlar, atomik kayit, revision ve tekrar korumasi',async()=>{
 const {ExcelImportService}=await import('../apps/api/dist/excel-import.service.js');const ExcelJS=requireApi('exceljs');const excel=new ExcelImportService(app);const p=await app.manager.findOneByOrFail(ProductEntity,{});const details=JSON.parse(p.dataJson);details.technical={L1:100};p.dataJson=JSON.stringify(details);p.revision++;await app.manager.save(p);const originalCount=await app.manager.count(ProductEntity);const originalRoutes=await app.manager.find(ProductionRoute);
 const file=async rows=>{const book=new ExcelJS.Workbook();const sheet=book.addWorksheet('Ölçüler');sheet.addRow(['Üretim Kodu','L1','L2','P']);for(const r of rows)sheet.addRow(r);return Buffer.from(await book.xlsx.writeBuffer()).toString('base64')};
 const good=await file([[p.code,999,'12,5',1.25]]);await assert.rejects(()=>excel.preview(good,'planlama'),e=>e.getStatus()===403);await assert.rejects(()=>excel.preview('not-xlsx','arge'),e=>e.getStatus()===400);
 const checkBook=new ExcelJS.Workbook();const checkSheet=checkBook.addWorksheet('D1');checkSheet.addRow(['Üretim Kodu','Nominal Çap / Diş Ölçüsü','D1 (Gerçek Çap Ölçüsü)']);checkSheet.addRow([p.code,'M08',8.01]);const checkBookBuffer=await checkBook.xlsx.writeBuffer();await assert.rejects(()=>excel.preview(Buffer.from(checkBookBuffer).toString('base64'),'arge'),e=>e.getStatus()===400);
 const preview=await excel.preview(good,'arge');assert.equal(preview.blocked,false);assert.equal(preview.counts.ready,1);assert.deepEqual(preview.rows[0].retained,['L1']);assert.deepEqual(preview.rows[0].changes.map(c=>[c.field,c.after]),[['L2',12.5],['P',1.25]]);assert.equal(JSON.parse((await app.manager.findOneByOrFail(ProductEntity,{id:p.id})).dataJson).technical.L2,undefined);
 const mixed=await file([[p.code,null,20,null],['UNKNOWN',null,10,null]]);const bad=await excel.preview(mixed,'arge');assert.equal(bad.counts.error,1);await assert.rejects(()=>excel.apply({file:mixed,previewHash:bad.hash,requestId:randomUUID(),fileName:'bad.xlsx'},'arge'),e=>e.getStatus()===400);
 assert.equal((await excel.preview(await file([[p.code,null,-1,null]]),'arge')).counts.error,1);assert.equal((await excel.preview(await file([[p.code,null,{formula:'1+1',result:2},null]]),'arge')).counts.error,1);assert.equal((await excel.preview(await file([[p.code,null,10,null],[p.code,null,20,null]]),'arge')).counts.error,1);
 await app.manager.update(ProductEntity,{id:p.id},{revision:p.revision+1});await assert.rejects(()=>excel.apply({file:good,previewHash:preview.hash,requestId:randomUUID(),fileName:'stale.xlsx'},'arge'),e=>e.getStatus()===409);
 const fresh=await excel.preview(good,'arge');const body={file:good,previewHash:fresh.hash,requestId:randomUUID(),fileName:'test.xlsx'};const result=await excel.apply(body,'arge');assert.equal(result.updated,1);assert.equal(result.fields,2);assert.deepEqual(await excel.apply(body,'arge'),result);await assert.rejects(()=>excel.apply(body,'planlama'),e=>e.getStatus()===403);
 const saved=await app.manager.findOneByOrFail(ProductEntity,{id:p.id});const savedData=JSON.parse(saved.dataJson);assert.deepEqual(savedData.technical,{L1:100,L2:12.5,P:1.25});delete savedData.technical;delete details.technical;assert.deepEqual(savedData,details);assert.equal(saved.code,p.code);assert.equal(saved.nameTr,p.nameTr);assert.equal(await app.manager.count(ProductEntity),originalCount);assert.deepEqual(await app.manager.find(ProductionRoute),originalRoutes);
 const noChange=await excel.preview(good,'arge');assert.equal(noChange.counts.skip,1);assert.equal(noChange.counts.ready,0);
 });
 await run('Toplu yeni urun Excel ciktisi icin batch filtresi yalniz ilgili urunleri getirir',async()=>{
 const ids=new Set((await app.manager.find(ProductEntity)).map(p=>p.id.toLowerCase()));const batches=await app.manager.find(BatchEntity);const batch=batches.find(b=>{const items=JSON.parse(b.resultJson).items;return items?.length&&items.every(p=>ids.has(p.id.toLowerCase()))});assert.ok(batch);const expected=JSON.parse(batch.resultJson).items.map(p=>p.id.toLowerCase()).sort();const actual=await service.list({batchId:batch.id},true);assert.deepEqual(actual.items.map(p=>p.id).sort(),expected);
 });
 await run('Ozel urun: Mikro kart secimi, tam kod-YM/BL, mevcut receteyi koruma ve baglanti',async()=>{
 const {SpecialProductionService}=await import('../apps/api/dist/special-production.service.js');const {ProductionExternalStock}=await import('../apps/api/dist/production-external-stock.entity.js');const specialService=new SpecialProductionService(app);const production=new ProductionService(app);const scheme=(await service.schemes()).find(s=>s.active&&s.config.threadSystem==='M');
 const make=async(diameter)=> (await service.create([{...base,schemeId:scheme.id,kind:'special',customerName:'TEST-OZEL-KATALOG',diameters:[diameter],cooling:'ICAR',direction:'LEFT'}],randomUUID(),'planlama')).items[0];
 const p1=await make('M04');const unlinked=await production.productRecipe(p1.id);assert.equal(unlinked.special,true);assert.equal(unlinked.items[0].linked,false);assert.equal(unlinked.items[0].error,undefined);
 const newInput={productId:p1.id,productRevision:p1.revision,semi:{mode:'new'},blank:{mode:'new'}};
 await assert.rejects(()=>specialService.preview(newInput,'arge'),e=>e.getStatus()===403);const newPlan=await specialService.preview(newInput,'planlama');assert.equal(newPlan.semi.code,p1.code+'-YM');assert.equal(newPlan.blank.code,p1.code+'-BL');assert.match(newPlan.semi.code,/-ICAR-L-YM$/);
 const createInput={...newInput,previewHash:newPlan.hash,requestId:randomUUID()};await assert.rejects(()=>specialService.create({...createInput,previewHash:'a'.repeat(64)},'planlama'),e=>e.getStatus()===409);const saved=await specialService.create(createInput,'planlama');assert.deepEqual(await specialService.create(createInput,'planlama'),saved);const recipe=await production.productRecipe(p1.id);assert.equal(recipe.items[0].linked,true);assert.equal(recipe.items[0].semi.code,p1.code+'-YM');assert.equal(recipe.items[0].blank.code,p1.code+'-BL');
 const ref=async(kind,code,blankCodes=[])=>{const row=app.manager.create(ProductionExternalStock,{id:randomUUID(),kind:'stock-'+kind,code,name:'Test '+code,active:true,dataJson:JSON.stringify({unit:'ADET',groups:[],blankCodes,source:{database:'MikroDesktop_SBACNC',readAt:new Date().toISOString()}})});await app.manager.save(row);ownedExternalIds.push(row.id);return row};
 const b=await ref('blank','TEST-OZEL-BL');const b2=await ref('blank','TEST-OZEL-BL2');const h=await ref('semi','TEST-OZEL-YM',[b.code]);const noBlank=await ref('semi','TEST-OZEL-YM2');
 const list=await specialService.catalog('semi','TEST-OZEL-YM',1);assert.equal(list.total,2);assert.equal(list.items.find(i=>i.code===h.code).blankOptions[0].code,b.code);
 const p2=await make('M05');const existingInput={productId:p2.id,productRevision:p2.revision,semi:{mode:'existing',referenceId:h.id},blank:{mode:'existing',referenceId:b.id}};await assert.rejects(()=>specialService.preview({...existingInput,blank:{mode:'existing',referenceId:b2.id}},'planlama'),e=>e.getStatus()===409);const existingPlan=await specialService.preview(existingInput,'planlama');await specialService.create({...existingInput,previewHash:existingPlan.hash,requestId:randomUUID()},'planlama');const two=await production.productRecipe(p2.id);assert.equal(two.items[0].semi.code,h.code);assert.equal(two.items[0].blank.code,b.code);
 const oldRecipe=await app.manager.findOneByOrFail(ProductionRecipe,{outputCardId:two.items[0].semi.id});const route=await production.route(p2.id,'semi');await production.saveRoute({...route,steps:[{operationCode:'FG',description:'Test kanal',workCenterType:'group',workCenterCode:'J',setupSeconds:60,runSeconds:10}]},'planlama');const savedRoute=await app.manager.findOneByOrFail(ProductionRoute,{outputCardId:two.items[0].semi.id});
 const p3=await make('M06');const third={...existingInput,productId:p3.id,productRevision:p3.revision};const thirdPlan=await specialService.preview(third,'planlama');await specialService.create({...third,previewHash:thirdPlan.hash,requestId:randomUUID()},'planlama');assert.deepEqual(await app.manager.findOneByOrFail(ProductionRecipe,{outputCardId:two.items[0].semi.id}),oldRecipe);assert.deepEqual(await app.manager.findOneByOrFail(ProductionRoute,{outputCardId:two.items[0].semi.id}),savedRoute);assert.equal((await production.productRecipe(p3.id)).items[0].semi.id,two.items[0].semi.id);
 const p4=await make('M08');const mixed={productId:p4.id,productRevision:p4.revision,semi:{mode:'new'},blank:{mode:'existing',referenceId:b2.id}};const mixedPlan=await specialService.preview(mixed,'planlama');await specialService.create({...mixed,previewHash:mixedPlan.hash,requestId:randomUUID()},'planlama');assert.equal((await production.productRecipe(p4.id)).items[0].blank.code,b2.code);
 const p5=await make('M10');const otherMixed={productId:p5.id,productRevision:p5.revision,semi:{mode:'existing',referenceId:noBlank.id},blank:{mode:'new'}};const otherPlan=await specialService.preview(otherMixed,'planlama');await app.manager.update(ProductionExternalStock,{id:noBlank.id},{name:'Test değişti'});await assert.rejects(()=>specialService.create({...otherMixed,previewHash:otherPlan.hash,requestId:randomUUID()},'planlama'),e=>e.getStatus()===409);const refreshed=await specialService.preview(otherMixed,'planlama');await specialService.create({...otherMixed,previewHash:refreshed.hash,requestId:randomUUID()},'planlama');const fifth=await production.productRecipe(p5.id);assert.equal(fifth.items[0].semi.code,noBlank.code);assert.equal(fifth.items[0].blank.code,p5.code+'-BL');
 });
 await run('Blank yeni DIN bicimi ve dis tipleri; mevcut baglantilar otomatik yeniden kodlanmaz',async()=>{
 const production=new ProductionService(app);const active=(await service.schemes()).find(s=>s.active&&s.config.threadSystem==='M');
 const group={...base,schemeId:active.id,selections:{series:['5'],flute:['4'],coating:['3'],form:['5'],blank:['1','2','3','4'],tolerance:['08']},diameters:['M10']};const generated=(await service.create([group],randomUUID(),'planlama')).items;const preview=await production.preview(generated.map(p=>p.id));assert.equal(preview.blocked,false);assert.deepEqual(preview.items.map(i=>i.blank.code).sort(),['HL-BL-PM-M10-D371','HL-BL-PM-M10-D374','HL-BL-PM-M10-D376','HL-BL-PM-M10-D5156'].sort());await production.create(generated.map(p=>p.id),preview.ruleVersion,Object.fromEntries(preview.items.map(i=>[i.productId,i.productRevision])),'planlama');const before=await app.manager.find(ProductionCard);const rules=await production.rules();await production.saveRules({...rules.config,blank:{...rules.config.blank,prefixByFlute:{...rules.config.blank.prefixByFlute,'4':'HX'}}},rules.version,'planlama');assert.deepEqual(await app.manager.find(ProductionCard),before);const linked=await production.preview(generated.map(p=>p.id));assert.deepEqual(linked.items.map(i=>i.blank.code).sort(),preview.items.map(i=>i.blank.code).sort());
 const {blankTransition}=await import('../apps/api/dist/blank-code-transition.js');const {defaultProductionRules}=requireApi('@mci/core');const b={id:'b',stage:'blank',code:'HL-BL-HSS-M03',name:'Blank',data:{unit:'ADET'}};const sources=[b,{id:'s1',stage:'semi',code:'7470-32080003',name:'DIN 371',data:{blankCodes:[b.code]}},{id:'s2',stage:'semi',code:'7470-33080003',name:'DIN 374',data:{blankCodes:[b.code]}}];const copy=structuredClone(sources);const plan=blankTransition(sources,defaultProductionRules.blank);assert.equal(plan.rows[0].targets.length,2);assert.equal(plan.rows[0].review,true);assert.deepEqual(sources,copy);assert.equal(blankTransition([b],defaultProductionRules.blank).rows[0].review,true);const legacy={...b,code:'HL-BL-HSS-M03 DIN376',name:'DIN 376'};assert.equal(blankTransition([legacy],defaultProductionRules.blank).rows[0].targets[0].code,'HL-BL-HSS-M03-D376');const special={...b,code:'1111111111-ICAR-L-BL'};assert.equal(blankTransition([special],defaultProductionRules.blank).rows[0].targets[0].code,special.code);
 });
 await run('Planlama stok alanlari, Ar-Ge teknik olcu/uretici kodu ve degismeyen nominal kod',async()=>{
 const {stockCardReferences}=await import('../apps/api/dist/stock-card-references.js');const entity=await app.manager.findOneByOrFail(ProductEntity,{});const old=(await service.detail(entity.id)).product;const group=stockCardReferences.groups.find(g=>g.code===old.stockCard.mainGroupCode)??{code:'',name:''};const stockCard={unit1Name:'ADET',mainGroupCode:group.code,sendToWeb:true};const beforeRoutes=await app.manager.find(ProductionRoute),beforeRecipes=await app.manager.find(ProductionRecipe);
 await assert.rejects(()=>service.update(old.id,old.revision,{stockCard},'arge'),e=>e.getStatus()===403);await assert.rejects(()=>service.update(old.id,old.revision,{customerGroupCode:'X'},'arge'),e=>e.getStatus()===403);await assert.rejects(()=>service.update(old.id,old.revision,{manufacturerCode:'X'},'planlama'),e=>e.getStatus()===403);await assert.rejects(()=>service.update(old.id,old.revision,{stockCard:{...stockCard,mainGroupCode:'UNKNOWN-GROUP'}},'planlama'),e=>e.getStatus()===400);
 const planned=await service.update(old.id,old.revision,{stockCard,customerGroupCode:'TEST-GRUP'},'planlama');assert.equal(planned.stockCard.mainGroupName,group.name);assert.equal(planned.customerGroupCode,old.kind==='standard'?old.shortCode??'':'');assert.equal(planned.stockCard.sendToWeb,true);assert.equal(planned.code,old.code);await assert.rejects(()=>service.update(old.id,old.revision,{stockCard},'planlama'),e=>e.getStatus()===409);
 const researched=await service.update(old.id,planned.revision,{technical:{L2:8.01},manufacturerCode:'TEST-URETICI'},'arge');assert.equal(researched.technical.L2,8.01);assert.equal(researched.manufacturerCode,'TEST-URETICI');assert.equal(researched.code,old.code);assert.equal(researched.size,old.size);assert.deepEqual(researched.features,old.features);assert.deepEqual(researched.stockCard,planned.stockCard);assert.deepEqual(await app.manager.find(ProductionRoute),beforeRoutes);assert.deepEqual(await app.manager.find(ProductionRecipe),beforeRecipes);
 const plan=await new ProductionService(app).transferPlan([old.id]);const stock=plan.stockRequest.Mikro.stoklar.find(s=>s.sto_kod===old.code);assert.equal(stock.sto_birim1_ad,'ADET');assert.equal(stock.sto_anagrup_kod,group.code);assert.equal(stock.sto_webe_gonderilecek_fl,true);assert.equal(stock.sto_uretici_kodu,'TEST-URETICI');
 });
 await run('Mikro kaynak: eski 181 kodu, ham grup ve Ar-Ge ölçü güncellemesinde kodu koruma',async()=>{
 const scheme=(await service.schemes()).find(s=>s.active&&s.config.threadSystem==='M');const input={...base,schemeId:scheme.id,kind:'special',customerName:'SOURCE-TEST',diameters:['M37']};const created=(await service.create([input],randomUUID(),'planlama')).items[0];const entity=await app.manager.findOneByOrFail(ProductEntity,{id:created.id});const details=JSON.parse(entity.dataJson);details.features.direction='LEFT';details.technical={...details.technical,D1:37.02};details.stockCard={unit1Name:'ADET',mainGroupCode:'11.01',mainGroupName:'Envanter Dışı',sendToWeb:true};details.mikroImport={database:'MikroDesktop_SBACNC_TEST',sourceHash:'test',preserveSourceFields:true,lockedCoding:true,notes:[]};entity.code='181000000000999';entity.baseCode=entity.code;entity.dataJson=JSON.stringify(details);await app.manager.save(entity);const before=(await service.detail(entity.id)).product;assert.equal(before.kind,'special');assert.equal(before.stockCard.mainGroupCode,'11.01');const after=await service.update(entity.id,before.revision,{technical:{L2:37.01}},'arge');assert.equal(after.code,'181000000000999');assert.equal(after.technical.L2,37.01);assert.equal(after.technical.D1,37.02);await assert.rejects(()=>service.update(entity.id,after.revision,{technical:{D1:37.03}},'arge'),e=>e.getStatus()===400);assert.equal(after.stockCard.mainGroupCode,'11.01');await assert.rejects(()=>service.update(entity.id,after.revision,{features:{...after.features,flute:'5'}},'planlama'),e=>e.getStatus()===400);
 });
 await run('Planlama manuel TR/EN adlari; Ar-Ge, kaynak kodu ve sonraki teknik kayitta koruma',async()=>{
 const sourceEntity=await app.manager.findOneByOrFail(ProductEntity,{code:'181000000000999'});let source=(await service.detail(sourceEntity.id)).product;await assert.rejects(()=>service.update(source.id,source.revision,{nameTr:'Yetkisiz'},'arge'),e=>e.getStatus()===403);await assert.rejects(()=>service.update(source.id,source.revision,{nameTr:' '},'planlama'),e=>e.getStatus()===400);source=await service.update(source.id,source.revision,{nameTr:'Elle güncellenmiş özel ürün',nameEn:'Manually edited product'},'planlama');const named=await service.update(source.id,source.revision,{technical:{L1:123}},'arge');assert.equal(named.nameTr,'Elle güncellenmiş özel ürün');assert.equal(named.nameEn,'Manually edited product');assert.equal(named.code,'181000000000999');
 const scheme=(await service.schemes()).find(s=>s.active&&s.config.threadSystem==='M'),created=(await service.create([{...base,schemeId:scheme.id,kind:'special',customerName:'MANUAL-NAME-TEST',diameters:['M39']}],randomUUID(),'planlama')).items[0];const manual=await service.update(created.id,created.revision,{nameTr:'Özel ad',nameEn:'Custom name'},'planlama');const featureChanged=await service.update(manual.id,manual.revision,{features:{...manual.features,direction:'LEFT'}},'planlama');assert.equal(featureChanged.nameTr,'Özel ad');assert.equal(featureChanged.nameEn,'Custom name');
 });
  console.log('Gercek SQL Server testleri tamamlandi. Pilot DB ve PDM urunleri degistirilmedi.');
} finally {
  if(app.isInitialized)await app.destroy();
  if(migration.isInitialized){
    if(fixtureOwned){
      await migration.transaction(async manager=>{
        const {ProductionExternalStock}=await import('../apps/api/dist/production-external-stock.entity.js');for(const id of ownedExternalIds)await manager.delete(ProductionExternalStock,{id});
        for(const id of ownedFieldRows)await manager.delete(ProductionFieldConsumable,{id});
        for(const id of ownedConsumables)await manager.delete(ProductionConsumable,{id});
        await manager.query('DELETE FROM [ProductionRoute]; DELETE FROM [ProductionTemplate]; DELETE FROM [ProductionRecipeLine]; DELETE FROM [ProductionRecipe]; DELETE FROM [ProductionLink]; DELETE FROM [ProductionCard]; DELETE FROM [ChangeLog]; DELETE FROM [Product]; DELETE FROM [GenerationBatch]; DELETE FROM [ProductFamily];');
        const schemes=await manager.find(SchemeEntity);
        for(const s of schemes)if(!baseline.some(b=>b.id===s.id))await manager.delete(SchemeEntity,{id:s.id});
        await manager.getRepository(SchemeEntity).createQueryBuilder().update().set({active:false}).execute();
        for(const item of baseline)await manager.update(SchemeEntity,{id:item.id},{active:item.active});
      });
    }
    await migration.destroy();
  }
}



