import {stockCardReferences} from './stock-card-references.js';
import {automaticStockFields} from './automatic-stock-fields.js';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { randomInt, randomUUID, createHash } from 'node:crypto';
import { expandGroups, missingTechnical, technicalFields, resolveCandidate, suffix, validateConfig, type Candidate, type GenerationGroup, type Product, type ProductKind, type Role, type Scheme, type SchemeConfig, type Technical } from '@mci/core';
import { BatchEntity, ChangeEntity, FamilyEntity, ProductEntity, SchemeEntity } from './entities.js';
import { groupPdmChecks } from './pdm-report.js';
import {ProductionCard,ProductionLink,ProductionRecipe,ProductionRoute} from './production.entities.js';

export interface Filters { batchId?:string; q?: string; kind?: string; active?: string; incomplete?: string; page?: number; limit?: number }
const hash = (input: unknown) => createHash('sha256').update(JSON.stringify(input)).digest('hex');
// SQL Server uniqueidentifier değerlerini büyük harfle döndürebilir; API kimlikleri tek biçimde sunulur.
const schemeValue = (s: SchemeEntity): Scheme => ({ id: s.id.toLowerCase(), groupId: s.groupId.toLowerCase(), name: s.name, active: s.active, version: s.version, config: JSON.parse(s.configJson), createdAt: s.createdAt.toISOString() });

@Injectable()
export class ProductService {
  constructor(private readonly data: DataSource) {}
  private planner(role: Role) { if (role !== 'planlama') throw new ForbiddenException('Bu işlem Planlama yetkisi gerektirir.'); }
  private bad(error: unknown): never {
    if (error instanceof BadRequestException || error instanceof ConflictException || error instanceof NotFoundException || error instanceof ForbiddenException) throw error;
    if (error instanceof Error && 'driverError' in error) {
      const number = (error as any).driverError?.number;
      if ([2601, 2627].includes(number)) throw new ConflictException('Mevcutta bu kayıt veya kod var. İşlem bekletildi.');
      throw error;
    }
    throw new BadRequestException(error instanceof Error ? error.message : 'İşlem tamamlanamadı.');
  }
  private async locked<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    try {
      return await this.data.transaction(async manager => {
        const lock = await manager.query("DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=15000; SELECT @r AS result;");
        if (Number(lock[0].result) < 0) throw new ConflictException('Başka bir kayıt işlemi sürüyor; tekrar deneyin.');
        return work(manager);
      });
    } catch (e) { return this.bad(e); }
  }
  async schemes(manager = this.data.manager): Promise<Scheme[]> {
    return (await manager.find(SchemeEntity, { order: { name: 'ASC', version: 'DESC' } })).map(schemeValue);
  }
  async saveScheme(config: SchemeConfig, role: Role, groupId?: string) {
    this.planner(role);
    try { validateConfig(config); } catch (e) { this.bad(e); }
    if (config.sourceOnly) throw new BadRequestException('PDM kaynak tanımı yeni ürün oluşturmak için aktif edilemez.');
    return this.locked(async manager => {
      const old = groupId ? await manager.find(SchemeEntity, { where: { groupId } }) : [];
      if (groupId && !old.length) throw new NotFoundException('Algoritma grubu bulunamadı.');
      if (groupId) await manager.update(SchemeEntity, { groupId, active: true }, { active: false });
      const entity = manager.create(SchemeEntity, { id: randomUUID(), groupId: groupId ?? randomUUID(), version: Math.max(0, ...old.map(s => s.version)) + 1, name: config.name.trim(), active: true, configJson: JSON.stringify(config), createdAt: new Date() });
      await manager.save(entity);
      await this.log(manager, null, role, 'ALGORITHM_ACTIVATED', { schemeId: entity.id, version: entity.version, saved: true });
      return schemeValue(entity);
    });
  }
  async activateScheme(id: string, role: Role) {
    this.planner(role);
    return this.locked(async manager => {
      const entity = await manager.findOneBy(SchemeEntity, { id });
      if (!entity) throw new NotFoundException('Algoritma bulunamadı.');
      if(JSON.parse(entity.configJson).sourceOnly)throw new BadRequestException('PDM kaynak tanımı yeni ürün oluşturmak için aktif edilemez.');
      validateConfig(JSON.parse(entity.configJson));
      await manager.update(SchemeEntity, { groupId: entity.groupId, active: true }, { active: false });
      await manager.update(SchemeEntity, { id }, { active: true });
      await this.log(manager, null, role, 'ALGORITHM_ACTIVATED', { schemeId: id, version: entity.version });
      return { ok: true };
    });
  }
  productValue(p: ProductEntity, scheme: Scheme): Product {
    const details = JSON.parse(p.dataJson);
    Object.assign(details,automaticStockFields(details,scheme.config,p.kind));
    return { ...details, id: p.id.toLowerCase(), kind: p.kind as ProductKind, code: p.code, baseCode: p.baseCode, nameTr: p.nameTr, nameEn: p.nameEn,
      schemeId: scheme.id, schemeName: scheme.name, schemeVersion: scheme.version, active: p.active, revision: p.revision,
      createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString(), missing: missingTechnical(details.technical ?? {}) };
  }
  private query(filters: Filters, manager = this.data.manager) {
    const query = manager.getRepository(ProductEntity).createQueryBuilder('p');
    if(filters.batchId)query.andWhere("p.id IN (SELECT TRY_CONVERT(uniqueidentifier,JSON_VALUE([value],'$.id')) FROM OPENJSON((SELECT [resultJson] FROM [GenerationBatch] WHERE [id]=:batchId),'$.items'))",{batchId:filters.batchId});
    if (filters.kind && filters.kind !== 'all') query.andWhere('p.kind = :kind', { kind: filters.kind });
    if (filters.active && filters.active !== 'all') query.andWhere('p.active = :active', { active: filters.active === 'active' });
    if (filters.q?.trim()) {
      const escaped = filters.q.trim().replace(/[!%_\[\]]/g, '!$&');
      query.andWhere("(p.code LIKE :q ESCAPE '!' OR p.nameTr LIKE :q ESCAPE '!' OR p.nameEn LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.articleCode') LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.shortCode') LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.orderCode') LIKE :q ESCAPE '!' OR JSON_VALUE(p.dataJson,'$.customerName') LIKE :q ESCAPE '!')", { q: `%${escaped}%` });
    }
    if(filters.incomplete==='true')query.andWhere('('+technicalFields.map(f=>"JSON_VALUE(p.dataJson,'$.technical."+f.key+"') IS NULL").join(' OR ')+')');
    return query.orderBy('p.createdAt', 'DESC').addOrderBy('p.id', 'DESC');
  }
  async list(filters: Filters, all = false) {
    const query = this.query(filters);
    if (!all) query.skip(((filters.page ?? 1) - 1) * (filters.limit ?? 25)).take(filters.limit ?? 25);
    const [rows, total] = await query.getManyAndCount();
    const schemes = await this.schemes();
    return { items: rows.map(p => this.productValue(p, schemes.find(s => s.id === p.schemeId.toLowerCase())!)), total, page: filters.page ?? 1, limit: filters.limit ?? 25 };
  }
  async detail(id: string) {
    const p = await this.data.manager.findOneBy(ProductEntity, { id });
    if (!p) throw new NotFoundException('Ürün bulunamadı.');
    const scheme = await this.data.manager.findOneByOrFail(SchemeEntity, { id: p.schemeId });
    const history = await this.data.manager.find(ChangeEntity, { where: { productId: id }, order: { createdAt: 'DESC' }, take: 30 });
    return { product: this.productValue(p, schemeValue(scheme)), history: history.map(h => ({ id: h.id, role: h.role, action: h.action, createdAt: h.createdAt, details: JSON.parse(h.detailsJson) })) };
  }
  private async candidates(groups: GenerationGroup[], manager: EntityManager) {
    const candidates = expandGroups(groups, await this.schemes(manager));
    // Bu ölçekte 2000 adayın anahtarları bölünerek SQL Server parametre sınırı aşılmaz.
    const existing: ProductEntity[] = [];
    for (let i = 0; i < candidates.length; i += 500) {
      existing.push(...await manager.getRepository(ProductEntity).createQueryBuilder('p').where('p.identityKey IN (:...keys)', { keys: candidates.slice(i, i + 500).map(c => c.technicalKey) }).getMany());
    }
    const families = await manager.find(FamilyEntity);
    for (const c of candidates) {
      const match = existing.find(p => p.identityKey === c.technicalKey);
      if (match) { c.existingId = match.id; c.existingCode = match.code; c.error = 'Mevcutta bu kayıt var'; }
      const family = families.find(f => f.articleCode === c.articleCode);
      c.shortCode = family?.shortCode ?? null;
      c.orderCode = c.kind === 'standard' && c.shortCode ? `${c.shortCode} ${c.diameterCode}` : null;
      c.code = c.kind === 'standard' ? suffix(c.baseCode, c.cooling,c.features.direction,c.features.customLength) : `5 haneli kod${suffix('',c.cooling,c.features.direction,c.features.customLength)}`;
    }
    const codeCounts = new Map<string, number>();
    for (const c of candidates.filter(c => c.kind === 'standard')) codeCounts.set(c.code!, (codeCounts.get(c.code!) ?? 0) + 1);
    for (const c of candidates) if (c.kind === 'standard' && codeCounts.get(c.code!)! > 1) c.error = 'Seçilen kurallar farklı ürünlere aynı kodu üretiyor.';
    const codes = candidates.filter(c => c.kind === 'standard').map(c => c.code!);
    for (let i = 0; i < codes.length; i += 500) {
      const matches = await manager.getRepository(ProductEntity).createQueryBuilder('p').where('p.code IN (:...codes)', { codes: codes.slice(i, i + 500) }).getMany();
      for (const c of candidates) if (matches.some(p => p.code === c.code)) c.error ??= 'Mevcutta bu kod var';
    }
    return candidates;
  }
  async preview(groups: GenerationGroup[], role: Role) {
    this.planner(role);
    try {
      const items = await this.candidates(groups, this.data.manager);
      return { items, total: items.length, blocked: items.some(c => c.error), familyCount: new Set(items.map(c => c.articleCode).filter(Boolean)).size };
    } catch (e) { return this.bad(e); }
  }
  async create(groups: GenerationGroup[], requestId: string, role: Role) {
    this.planner(role);
    return this.locked(async manager => {
      const payloadHash = hash(groups);
      const previous = await manager.findOneBy(BatchEntity, { id: requestId });
      if (previous) {
        if (previous.payloadHash !== payloadHash) throw new ConflictException('Bu işlem anahtarı farklı bir seçim için kullanılmış. Önizlemeyi yenileyin.');
        return JSON.parse(previous.resultJson);
      }
      const items = await this.candidates(groups, manager);
      if (items.some(c => c.error)) throw new ConflictException({ message: 'Mevcutta bu kayıt var veya kod çakışması oluştu. İşlem bekletildi; hiçbir yeni ürün kaydedilmedi.', items: items.filter(c => c.error) });
      const families = await manager.find(FamilyEntity);
      const created: Product[] = [];
      const schemes = await this.schemes(manager);
      for (const candidate of items) {
        let family: FamilyEntity | null = null;
        if (candidate.kind === 'standard') family = await this.family(candidate.articleCode!, manager, families);
        let baseCode = candidate.baseCode;
        if (candidate.kind === 'special') {
          let available = false;
          for (let retry = 0; retry < 100; retry++) {
            baseCode = randomInt(10_000, 100_000).toString();
            if (!await manager.existsBy(ProductEntity, { baseCode })) { available = true; break; }
          }
          if (!available) throw new ConflictException('Özel kod atanamadı; yeniden deneyin.');
        }
        const details = { ...candidate, baseCode, code: suffix(baseCode, candidate.cooling,candidate.features.direction,candidate.features.customLength), shortCode: family?.shortCode ?? null,
          orderCode: family ? `${family.shortCode} ${candidate.diameterCode}` : null, technical: {} };
        Object.assign(details,automaticStockFields(details,schemes.find(s=>s.id===candidate.schemeId)!.config,candidate.kind));
        if(await manager.existsBy(ProductionCard,{code:details.code}))throw new ConflictException('Üretim kodu ham madde/Blank/yarı mamul kartında kullanılıyor.');
        delete details.existingId; delete details.existingCode; delete details.error;
        const now = new Date();
        const entity = manager.create(ProductEntity, { id: randomUUID(), kind: candidate.kind, code: details.code, baseCode,
          schemeId: candidate.schemeId, familyId: family?.id ?? null, technicalKey: candidate.technicalKey, identityKey: candidate.technicalKey,
          nameTr: candidate.nameTr, nameEn: candidate.nameEn, dataJson: JSON.stringify(details), active: true, revision: 1, createdAt: now, updatedAt: now });
        await manager.save(entity);
        await this.log(manager, entity.id, role, 'PRODUCT_CREATED', { code: entity.code, schemeId: entity.schemeId, requestId });
        created.push(this.productValue(entity, schemes.find(s => s.id === entity.schemeId.toLowerCase())!));
      }
      const result = { items: created, total: created.length };
      await manager.save(manager.create(BatchEntity, { id: requestId, payloadHash, resultJson: JSON.stringify(result), createdAt: new Date() }));
      return result;
    });
  }
  private async family(articleCode: string, manager: EntityManager, families: FamilyEntity[]) {
    let family = families.find(f => f.articleCode === articleCode);
    if (family) { if (!family.shortCode) throw new ConflictException('Bu ailenin kısa kodu belirsiz. Hata raporundan düzeltin.'); return family; }
    const used = new Set(families.map(f => f.shortCode));
    const legacyCodes=await manager.query("SELECT DISTINCT JSON_VALUE([dataJson],'$.shortCode') AS code FROM [Product] WHERE JSON_VALUE([dataJson],'$.shortCode') IS NOT NULL");
    for(const row of legacyCodes)used.add(row.code);
    if ([...used].filter(code=>/^[1-9][0-9]{3}$/.test(code??'')).length >= 9000) throw new ConflictException('4 haneli aile kodu kapasitesi dolu.');
    let shortCode = '';
    for (let i = 0; i < 200; i++) { const value = randomInt(1000, 10000).toString(); if (!used.has(value)) { shortCode = value; break; } }
    if (!shortCode) for (let i = 1000; i < 10000; i++) if (!used.has(i.toString())) { shortCode = i.toString(); break; }
    if (!shortCode) throw new ConflictException('Aile kodu atanamadı.');
    family = manager.create(FamilyEntity, { id: randomUUID(), articleCode, shortCode, createdAt: new Date() });
    await manager.save(family); families.push(family); return family;
  }
  async update(id: string, revision: number, patch: { procurementType?:'manufactured'|'purchased';nameTr?:string;nameEn?:string;features?: Record<string, string>; technical?: Technical; baseCode?: string; active?: boolean;customerName?:string;stockCard?:{unit1Name:string;mainGroupCode:string;sendToWeb:boolean};customerGroupCode?:string;manufacturerCode?:string }, role: Role) {
    if (role === 'arge' && (patch.procurementType!==undefined || patch.features !== undefined || patch.baseCode !== undefined || patch.active !== undefined || patch.customerName!==undefined||patch.stockCard!==undefined||patch.customerGroupCode!==undefined||patch.nameTr!==undefined||patch.nameEn!==undefined)) throw new ForbiddenException('Ar-Ge yalnız teknik ölçüleri güncelleyebilir.');
    if (role === 'planlama' && (patch.technical !== undefined||patch.manufacturerCode!==undefined)) throw new ForbiddenException('Teknik ölçüleri Ar-Ge günceller.');
    if(patch.technical&&Object.hasOwn(patch.technical,'D1'))throw new BadRequestException('Gerçek D1 alanı kaldırıldı. Nominal çap kodlama özelliklerinde tutulur.');
    return this.locked(async manager => {
      const p = await manager.findOneBy(ProductEntity, { id });
      if (!p) throw new NotFoundException('Ürün bulunamadı.');
      if (p.revision !== revision) throw new ConflictException('Kayıt başka bir işlemde değişti. Güncel kaydı açıp tekrar deneyin.');
      const before = { code: p.code, nameTr:p.nameTr,nameEn:p.nameEn,data: JSON.parse(p.dataJson), active: p.active };
      const details = JSON.parse(p.dataJson);
      if(patch.procurementType!==undefined&&patch.procurementType!==(details.procurementType??'manufactured')){
        if(patch.procurementType==='purchased'&&(await manager.existsBy(ProductionLink,{productId:id})||await manager.existsBy(ProductionRecipe,{outputProductId:id})||await manager.existsBy(ProductionRoute,{outputProductId:id})))throw new ConflictException('Bu üründe kayıtlı üretim bağlantısı, reçete veya rota var. Kayıtlar korunuyor; tedarik şekli değiştirilmedi.');
        details.procurementType=patch.procurementType;
      }
      if(details.mikroImport?.lockedCoding&&(patch.baseCode!==undefined&&patch.baseCode!==p.baseCode||patch.features&&hash(patch.features)!==hash(details.features)))throw new BadRequestException('Bu kaynak ürünün kod eşlemesi doğrulanmalı. Kod/özellik değişikliği aktarım kontrolünden sonra yapılabilir.');
      if(patch.stockCard!==undefined){const input=patch.stockCard,unit=input.unit1Name.trim(),code=input.mainGroupCode.trim();if(!unit||unit.length>10||code.length>25||typeof input.sendToWeb!=='boolean')throw new BadRequestException('Stok kartı alanlarını kontrol edin.');const group=stockCardReferences.groups.find(g=>g.code===code);if(code&&!group&&code!==details.stockCard?.mainGroupCode)throw new BadRequestException('Ana grup kodunu Mikro tanım listesinden seçin.');details.stockCard={unit1Name:unit,mainGroupCode:code,mainGroupName:group?.name??(code?details.stockCard?.mainGroupName??'':''),sendToWeb:input.sendToWeb};}
      if(patch.customerGroupCode!==undefined){const value=patch.customerGroupCode.trim();if(value.length>25)throw new BadRequestException('Müşteri grup kodu en fazla 25 karakter olabilir.');details.customerGroupCode=value;}
      if(patch.manufacturerCode!==undefined){const value=patch.manufacturerCode.trim();if(value.length>25)throw new BadRequestException('Üretici kodu en fazla 25 karakter olabilir.');details.manufacturerCode=value;}
      if(patch.customerName!==undefined){if(p.kind!=='special'||!patch.customerName.trim()||patch.customerName.trim().length>200)throw new BadRequestException('Müşteri adı yalnız özel ürünlerde 1–200 karakter olabilir.');details.customerName=patch.customerName.trim();}
      const scheme = schemeValue(await manager.findOneByOrFail(SchemeEntity, { id: p.schemeId }));
      if (patch.features && (scheme.config.components.some(c => c.fixed === undefined && !c.derived && details.features[c.key] !== patch.features![c.key]) || ['cooling','direction',...(p.kind==='special'?['material','customLength']:[])].some(key=>details.features[key]!==patch.features![key]))) {
        const codingChanged = scheme.config.components.some(c => c.fixed === undefined && !c.derived && details.features[c.key] !== patch.features![c.key]);
        const candidate = resolveCandidate(scheme, p.kind as ProductKind, patch.features);
        const match = await manager.getRepository(ProductEntity).createQueryBuilder('other').where('other.identityKey=:key AND other.id<>:id',{key:candidate.technicalKey,id:p.id}).getOne();
        if (match && match.id.toLowerCase() !== p.id.toLowerCase()) throw new ConflictException('Mevcutta bu kayıt var; değişiklik kaydedilmedi.');
        const sameFamily=candidate.kind==='standard'&&candidate.articleCode===details.articleCode;
        const family = candidate.kind === 'standard' ? (sameFamily?await manager.findOneByOrFail(FamilyEntity,{id:p.familyId!}):await this.family(candidate.articleCode!, manager, await manager.find(FamilyEntity))) : null;
        const shortCode=sameFamily?details.shortCode:family?.shortCode??null;
        Object.assign(details, candidate, { shortCode, orderCode: family ? `${shortCode} ${candidate.diameterCode}` : null });
        p.familyId = family?.id ?? null; p.technicalKey = candidate.technicalKey; p.identityKey=candidate.technicalKey; p.nameTr = details.manualNames?.tr?before.nameTr:candidate.nameTr; p.nameEn = details.manualNames?.en?before.nameEn:candidate.nameEn;
        if(details.source)details.source.featuresEdited=true;
        if (p.kind === 'standard' && codingChanged) p.baseCode = candidate.baseCode;
      }
      if (patch.baseCode !== undefined) {
        if (p.kind === 'special' && !/^[1-9][0-9]{4}$/.test(patch.baseCode)&&patch.baseCode!==p.baseCode) throw new BadRequestException('Yeni özel ana kod sıfırla başlamayan 5 rakam olmalı.');
        p.baseCode = patch.baseCode;
      }
      if (patch.technical !== undefined) details.technical = { ...details.technical, ...patch.technical };
      if (patch.active !== undefined) p.active = patch.active;
      if(patch.baseCode!==undefined||hash(details.features)!==hash(before.data.features))p.code = suffix(p.baseCode, details.features.cooling ?? 'EXTERNAL',details.features.direction??'RIGHT',p.kind==='special'?details.features.customLength:undefined);
      if(await manager.existsBy(ProductionCard,{code:p.code}))throw new ConflictException('Bu kod üretim stok kartında kullanılıyor.');
      details.code = p.code; details.baseCode = p.baseCode;
      if(details.mikroImport&&hash(details.features)!==hash(before.data.features))details.mikroImport.featuresEdited=true;
      Object.assign(details,automaticStockFields(details,scheme.config,p.kind));
      if(p.code!==before.code||hash(details.features)!==hash(before.data.features)){
        const link=await manager.findOneBy(ProductionLink,{productId:p.id});
        if(link){const route=await manager.findOneBy(ProductionRoute,{outputProductId:p.id});await manager.delete(ProductionRoute,{outputProductId:p.id});const recipe=await manager.findOneBy(ProductionRecipe,{outputProductId:p.id});await manager.delete(ProductionRecipe,{outputProductId:p.id});await manager.delete(ProductionLink,{productId:p.id});details.productionNeedsReview=true;await this.log(manager,p.id,role,'PRODUCTION_LINK_REVIEW_REQUIRED',{beforeLink:link,beforeRecipe:recipe,beforeRoute:route});}
      }
      if(patch.nameTr!==undefined){const value=patch.nameTr.trim();if(!value||value.length>127)throw new BadRequestException('Türkçe ad 1–127 karakter olmalı.');p.nameTr=value;details.manualNames={...details.manualNames,tr:true};}
      if(patch.nameEn!==undefined){const value=patch.nameEn.trim();if(value.length>127)throw new BadRequestException('İngilizce ad en fazla 127 karakter olabilir.');p.nameEn=value;details.manualNames={...details.manualNames,en:true};}
      details.nameTr=p.nameTr;details.nameEn=p.nameEn;
      p.dataJson = JSON.stringify(details); p.revision++; p.updatedAt = new Date();
      await manager.save(p);
      await this.log(manager, p.id, role, 'PRODUCT_UPDATED', { before, after: { code: p.code, data: details, active: p.active } });
      return this.productValue(p, scheme);
    });
  }
  private async log(manager: EntityManager, productId: string | null, role: Role, action: string, details: unknown) {
    await manager.save(manager.create(ChangeEntity, { id: randomUUID(), productId, role, action, detailsJson: JSON.stringify(details), createdAt: new Date() }));
  }
  async remove(id:string,revision:number,role:Role){
    this.planner(role);
    return this.locked(async manager=>{
      const product=await manager.findOneBy(ProductEntity,{id});
      if(!product)throw new NotFoundException('Ürün bulunamadı.');
      if(product.revision!==revision)throw new ConflictException('Kayıt başka bir işlemde değişti. Güncel kaydı açıp tekrar deneyin.');
      const productionRoute=await manager.findOneBy(ProductionRoute,{outputProductId:product.id});
      await manager.delete(ProductionRoute,{outputProductId:product.id});
      const productionRecipe=await manager.findOneBy(ProductionRecipe,{outputProductId:product.id});
      const productionLink=await manager.findOneBy(ProductionLink,{productId:product.id});
      await manager.delete(ProductionRecipe,{outputProductId:product.id});await manager.delete(ProductionLink,{productId:product.id});
      await manager.update(ChangeEntity,{productId:product.id},{productId:null});
      await manager.query("DELETE FROM [GenerationBatch] WHERE EXISTS(SELECT 1 FROM OPENJSON([resultJson],'$.items') AS item WHERE TRY_CONVERT(uniqueidentifier,JSON_VALUE(item.value,'$.id'))=@0)",[product.id]);
      await manager.delete(ProductEntity,{id:product.id});
      await this.log(manager,null,role,'PRODUCT_DELETED',{deletedProductId:product.id,code:product.code,before:JSON.parse(product.dataJson),revision:product.revision,productionRecipe,productionLink,productionRoute});
      return {ok:true,deletedId:product.id.toLowerCase(),code:product.code};
    });
  }
  async health() {
    await this.data.query('SELECT 1 AS ok');
    const rows = await this.data.query("SELECT SERVERPROPERTY('ProductVersion') AS version, SERVERPROPERTY('Edition') AS edition");
    return { status: 'ok', database: 'SQL Server', version: rows[0].version, edition: rows[0].edition, mode: 'local-pilot', productCount: await this.data.manager.count(ProductEntity) };
  }
  async importStatus(){
    const rows=await this.data.query("SELECT COUNT(*) AS total FROM [Product] WHERE schemeId IN (SELECT id FROM CodingScheme WHERE JSON_VALUE(configJson,'$.sourceOnly')='true')");
    return {importedProducts:Number(rows[0].total)>0,importedCount:Number(rows[0].total)};
  }
  async pdmReport(){
    const rows=await this.data.query("SELECT p.id,p.code,p.nameTr,f.articleCode,CASE WHEN f.shortCode IS NULL THEN JSON_VALUE(p.dataJson,'$.shortCode') ELSE f.shortCode END AS shortCode,NULL AS orderCode,NULL AS sheet,NULL AS row FROM Product p JOIN ProductFamily f ON f.id=p.familyId WHERE p.kind='standard' ORDER BY p.code");
    const checks=groupPdmChecks(rows);const ids=[...new Set([...checks.sharedCodes,...checks.familyConflicts].flatMap(g=>g.products.map(p=>p.id)))];const details=new Map<string,any>();
    for(let i=0;i<ids.length;i+=400){const batch=ids.slice(i,i+400);const values=await this.data.query("SELECT id,JSON_VALUE(dataJson,'$.orderCode') AS orderCode,COALESCE(JSON_VALUE(dataJson,'$.source.sheet'),JSON_VALUE(dataJson,'$.mikroImport.database')) AS sheet,JSON_VALUE(dataJson,'$.source.row') AS row FROM Product WHERE id IN ("+batch.map((_,n)=>'@'+n).join(',')+")",batch);for(const value of values)details.set(value.id.toLowerCase(),value);}
    for(const group of [...checks.sharedCodes,...checks.familyConflicts])for(const row of group.products)Object.assign(row,details.get(row.id),{id:row.id.toLowerCase()});
    const latest=await this.data.manager.findOne(ChangeEntity,{where:[{action:'PDM_IMPORTED'},{action:'MIKRO_TEST_FULL_IMPORTED'}],order:{createdAt:'DESC'}});
    const current=await this.importStatus();
    const summary=latest&&current.importedProducts?JSON.parse(latest.detailsJson):null;
    return {...checks,imported:summary?{total:summary.total??summary.products,sourceName:summary.sourceName??summary.database,importedAt:summary.importedAt,sheets:summary.sheets??[],notes:summary.notes??[]}:null};
  }
}

