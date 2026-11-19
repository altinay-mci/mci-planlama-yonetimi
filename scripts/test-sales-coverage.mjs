import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {defaultSalesView} from '../packages/core/dist/sales-view-preferences.js';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),{createServer}=await import(pathToFileURL(require.resolve('vite')).href);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:'apps/web',server:{middlewareMode:true},appType:'custom'});
try{
 const {salesCoverage}=await server.ssrLoadModule('/src/sales-coverage.ts'),{default:Cards}=await server.ssrLoadModule('/src/SalesCoverageCards.tsx');
 const model=(left,ready,semi,fason,producing)=>({order:{remaining:left},ready,semiAvailable:semi,fason,producing});
 for(const e of [model(120,70,0,50,0),model(140,96,44,0,0),model(140,35,0,0,105),model(50,0,0,0,0),model(0,100,50,50,50),model(7,5,7,3,10)]){const original=JSON.stringify(e),s=salesCoverage(e);assert(s.every(s=>s.quantity>=0&&s.percent>=0&&s.percent<=100));assert.equal(s.reduce((n,s)=>n+s.quantity,0),e.order.remaining);assert.equal(JSON.stringify(e),original);}
 assert.equal(salesCoverage(model(50,0,0,0,0)).find(s=>s.id==='missing').quantity,50);
 assert.equal(salesCoverage(model(7,5,7,3,10)).find(s=>s.id==='finished').quantity,5);
 const entry={...model(120,70,0,50,0),order:{id:'A',number:'ORD-A',customer:'120.01 · TAM MÜŞTERİ ÜNVANI',code:'P',remaining:120,quantity:180,delivered:60,due:'2026-11-25'},product:{name:'Test ürün'},uncoatedUsed:0,production:[],fasonSources:[],state:'partial'};
 const prefs=defaultSalesView(),render=visible=>renderToStaticMarkup(React.createElement(Cards,{rows:[entry],visible,widths:prefs.widths,activeId:'A',onSelect(){},onDetails(){},onJob(){},progress:new Map(),loading:false,today:'2026-11-19'}));
 const shown=render(prefs.visible);assert(shown.includes('TAM MÜŞTERİ ÜNVANI'));assert(shown.includes('ORD-A'));assert(shown.includes('Mamul 70 adet'));assert(shown.includes('Fason 50 adet'));assert(!shown.includes('NaN'));
 const hidden=render(prefs.visible.filter(c=>c!=='fason'));assert(hidden.includes('gizli alanlar 50 adet'));assert(!hidden.includes('Fason 50 adet'));assert(!hidden.includes('Fason çıkış ve bekleme bilgileri'));
 console.log('PASS: remaining-quantity partition including excess/empty inputs; read-only model; complete identity; hidden fields masked without renormalizing the coverage line.');
}finally{await server.close()}
