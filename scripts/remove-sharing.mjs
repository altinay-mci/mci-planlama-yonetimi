import fs from 'node:fs';
import assert from 'node:assert/strict';
process.argv.push('migration:remove-sharing');
const {default:db}=await import('../apps/api/dist/database.js');
const tables=['Product','ProductionCard','ProductionLink','ProductionRecipe','ProductionRecipeLine','ProductionRoute','ProductionTemplate'];
try{await db.initialize();assert.equal(db.options.database,'MciProductPilot');const before={};for(const table of tables)before[table]=await db.query('SELECT * FROM ['+table+'] ORDER BY '+(table==='ProductionLink'?'productId':'id'));
fs.writeFileSync('.local/remove-sharing-before.json',JSON.stringify(before,null,2));
await db.runMigrations();
for(const table of tables){const after=await db.query('SELECT * FROM ['+table+'] ORDER BY '+(table==='ProductionLink'?'productId':'id'));if(table==='ProductionTemplate'){assert.equal(after.length,0);continue;}if(table==='ProductionRoute'){assert.equal(after.length,before[table].length);for(let i=0;i<after.length;i++){const expected={...before[table][i],templateId:null,revision:before[table][i].revision+(before[table][i].templateId?1:0)};assert.deepEqual(after[i],expected);}}else assert.deepEqual(after,before[table]);}
console.log('PASS pilot migration: ürün/kart/reçete/miktarlar ve rota içerikleri korundu; şablon bağlantıları kaldırıldı.');
console.log('Arşivlenen şablon: '+before.ProductionTemplate.length+'; korunan rota: '+before.ProductionRoute.length);
}finally{if(db.isInitialized)await db.destroy();}
