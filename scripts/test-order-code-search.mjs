import assert from 'node:assert/strict';
import data from '../apps/api/dist/database.js';
import {ProductionService} from '../apps/api/dist/production.service.js';
import {SpecialProductionService} from '../apps/api/dist/special-production.service.js';
import {ProductService} from '../apps/api/dist/product.service.js';
import {productionOrderCodeSql} from '../apps/api/dist/product-search-sql.js';
assert.throws(()=>productionOrderCodeSql('unsafe;query'));
try{
 data.setOptions({connectionTimeout:10000,requestTimeout:12000});console.log('Connecting local test database');
 await data.initialize();console.log('Selecting linked product alias');assert.equal(data.options.database,'MciProductPilot');
 const rows=await data.query("SELECT TOP 1 p.code,JSON_VALUE(p.dataJson,'$.orderCode') orderCode,b.code blankCode,h.code semiCode FROM Product p JOIN ProductionLink l ON l.productId=p.id JOIN ProductionCard b ON b.id=l.blankId JOIN ProductionCard h ON h.id=l.semiId WHERE JSON_VALUE(p.dataJson,'$.orderCode') IS NOT NULL ORDER BY p.code");
 assert.ok(rows.length);const item=rows[0];assert.ok(item.orderCode);
 console.log('Alias selected: '+item.orderCode);const products=new ProductService(data);const production=new ProductionService(data);const special=new SpecialProductionService(data);
 const result=await products.list({q:item.orderCode,page:1,limit:20});assert.ok(result.items.some(p=>p.code===item.code));
 console.log('Product lookup passed; checking production card aliases');const cards=await production.cards('all',item.orderCode,1);assert.ok(cards.items.some(c=>c.code===item.blankCode));assert.ok(cards.items.some(c=>c.code===item.semiCode));
 console.log('Card lookup passed; checking routes');await production.routeLibrary(item.orderCode,1);
 console.log('Route lookup passed; checking special catalogs');await special.catalog('semi',item.orderCode,1);await special.catalog('blank',item.orderCode,1);
 console.log('PASS: product order-code search across local products, linked production cards, route library and special-product catalog. Alias: '+item.orderCode+'. Read-only.');
}finally{if(data.isInitialized)await data.destroy()}
