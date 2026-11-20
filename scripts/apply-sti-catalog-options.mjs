import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import data from '../apps/api/dist/database.js';
import {ProductService} from '../apps/api/dist/product.service.js';
import {ProductionService} from '../apps/api/dist/production.service.js';
const require=createRequire(import.meta.url),{addStiCatalogOptions,validateConfig}=require('../packages/core/dist/index.js');
const apply=process.argv.includes('--apply');
if(!['127.0.0.1','localhost'].includes(data.options.host)||data.options.database!=='MciProductPilot')throw Error('Yalnız yerel MciProductPilot veritabanında çalıştırılabilir.');
await data.initialize();
try{
 const products=new ProductService(data),production=new ProductionService(data);
 const active=(await products.schemes()).filter(s=>s.active&&!s.config.sourceOnly&&['M','MF','UNC','UNF'].includes(s.config.threadSystem));
 for(const family of ['M','MF','UNC','UNF'])if(!active.some(s=>s.config.threadSystem===family))throw Error(family+' aktif algoritması bulunamadı.');
 const plans=active.map(old=>({old,config:addStiCatalogOptions(old.config)}));for(const p of plans)validateConfig(p.config);
 const changes=plans.filter(p=>JSON.stringify(p.old.config)!==JSON.stringify(p.config));
 const rules=await production.rules(),nextRules=structuredClone(rules.config);if(!nextRules.blank.dinSuffixes.includes('DIN8140'))nextRules.blank.dinSuffixes.push('DIN8140');
 const rulesChanged=JSON.stringify(nextRules)!==JSON.stringify(rules.config);
 console.log(JSON.stringify({apply,schemes:changes.map(p=>({name:p.old.name,from:p.old.version,to:p.old.version+1})),blankRulesChange:rulesChanged}));
 if(apply){
  const fingerprint=async()=>createHash('sha256').update(JSON.stringify(await data.query('SELECT [id],[code],[baseCode],[schemeId],[nameTr],[nameEn],[revision],[dataJson],[updatedAt] FROM [Product] ORDER BY [id]'))).digest('hex');
  const before=await fingerprint();
  const directory=resolve('.local/backups/sti-catalog-'+new Date().toISOString().replace(/[:.]/g,'-'));await mkdir(directory,{recursive:true});
  await writeFile(resolve(directory,'before.json'),JSON.stringify({active,rules,productFingerprint:before},null,2));
  const applied=[];
  for(const p of changes){const draft=await products.saveScheme(p.config,'planlama',p.old.groupId);await products.activateScheme(draft.id,'planlama');applied.push({family:p.config.threadSystem,id:draft.id,version:draft.version});}
  if(rulesChanged)await production.saveRules(nextRules,rules.version,'planlama');
  const after=await fingerprint();if(before!==after)throw Error('Ürün verisi işlem sırasında değişti; eşzamanlı kayıtları kontrol edin.');
  await writeFile(resolve(directory,'after.json'),JSON.stringify({applied,productFingerprint:after,rules:await production.rules()},null,2));
  console.log(JSON.stringify({applied,existingProductsUnchanged:true,backup:directory}));
 }
}finally{await data.destroy()}
