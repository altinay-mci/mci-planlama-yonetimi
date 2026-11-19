import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createServer}=await import(pathToFileURL(require.resolve('vite')).href);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:fileURLToPath(new URL('../apps/web',import.meta.url)),server:{middlewareMode:true},appType:'custom'});
try{
 const {salesOrderRows}=await server.ssrLoadModule('/src/sales-order-model.ts');
 const {normalizePlanningSnapshot}=await server.ssrLoadModule('/src/planning-snapshot.ts');
 const data=normalizePlanningSnapshot(JSON.parse(await fs.readFile('.local/planning/last-read.json','utf8')));
 const start=performance.now(),rows=salesOrderRows(data);assert.equal(rows.length,data.orders.length);
 const used=new Map();for(const r of rows){assert(r.ready>=0&&r.ready<=r.order.remaining);assert(r.semiAvailable>=0);assert.equal(r.order.quantity,data.orders.find(o=>o.id===r.order.id).quantity);for(const u of r.uncoatedStock)used.set(u.code,(used.get(u.code)??0)+u.allocated)}
 for(const [code,n] of used){const i=data.items.find(i=>i.code===code),r=data.rows.find(r=>r.code===code);assert(n<=Math.max(0,(i.stock??0)-(r?.stockUsed??0))+1e-6)}
 console.log('PASS: sales source allocation, order/remaining quantities, uncoated stock shared without duplication;',rows.length,'orders in',Math.round(performance.now()-start),'ms');
 const {SalesStatus,SalesJobProgress}=await server.ssrLoadModule('/src/SalesStatus.tsx');
 for(const state of ['ready','partial','fason','production','waiting','control']){const html=renderToStaticMarkup(React.createElement(SalesStatus,{state,onClick(){}}));assert(html.includes('<svg'));assert(html.includes('<button'))}
 const html=renderToStaticMarkup(React.createElement(SalesJobProgress,{job:{progress:{percent:49.2},currentOperation:'Diş açma',operations:[{operation:'FG',percent:100},{operation:'TG',percent:97}]},onClick(){},loading:false,error:''}));assert(html.includes('%49,2'));assert(html.includes('Diş açma'));assert(html.includes('%97'));assert(html.includes('conic-gradient'));
 const unknown=renderToStaticMarkup(React.createElement(SalesJobProgress,{job:null,onClick(){},loading:false,error:''}));assert(!unknown.includes('%0'));
 const {default:SalesOperations}=await server.ssrLoadModule('/src/SalesOperations.tsx');const screen=renderToStaticMarkup(React.createElement(SalesOperations,{api:async()=>({})}));assert(screen.includes('Sipariş durumu'));assert(!screen.includes('İş emri oluştur'));assert(!screen.includes('İş emrini kapat'));
 const {default:SalesFocusWorkspace}=await server.ssrLoadModule('/src/SalesFocusWorkspace.tsx');
const jobs=new Map();for(const e of rows)for(const j of e.production)jobs.set(j.id+'\0'+j.code,{progress:{percent:49.2},currentOperation:'Diş açma',operations:[{operation:'FG',percent:100},{operation:'TG',percent:97}]});
for(const chosen of [rows[0],rows.find(e=>e.production.length),rows.find(e=>e.fasonSources.length)].filter(Boolean)){
const panel=renderToStaticMarkup(React.createElement(SalesFocusWorkspace,{rows:rows.slice(0,20),selected:chosen,onSelect(){},onJob(){},progress:jobs,progressBusy:false,progressError:''}));
assert.equal((panel.match(/scope="col"/g)??[]).length,3);assert.equal((panel.match(/aria-selected=/g)??[]).length,20);assert(panel.includes('Sipariş miktarı'));assert(panel.includes('Kalan miktar'));assert(panel.includes(chosen.order.number));assert(panel.includes('sales-inspector'));assert(!panel.includes('İş emri oluştur'));assert(!panel.includes('aria-modal'));assert(!panel.includes('NaN'));if(chosen.production.length)assert(panel.includes('%49,2'));
}
console.log('PASS: Focus Desk three-column list, selected order quantities/sources, production percentages, read-only detail panel');
const {default:SalesOrderTable}=await server.ssrLoadModule('/src/SalesOrderTable.tsx');
const {customerLabel}=await server.ssrLoadModule('/src/SalesOrderTable.tsx');
assert.equal(customerLabel('120.01.0102 · WOXER OTOMOTİV SANAYİ İÇ VE DIŞ TİCARET LİMİTED ŞİRKETİ'),'WOXER OTOMOTİV SANAYİ İÇ VE DIŞ TİCARET LİMİTED ŞİRKETİ');
assert.equal(customerLabel('3M SANAYİ VE TİCARET'),'3M SANAYİ VE TİCARET');
assert.equal(customerLabel('ABC · DIŞ TİCARET'),'ABC · DIŞ TİCARET');
const flat=renderToStaticMarkup(React.createElement(SalesOrderTable,{rows:rows.slice(0,20),selected:rows[0],onSelect(){},onJob(){},progress:jobs,progressBusy:false,api:async()=>({})}));
assert.equal((flat.match(/role="listitem"/g)??[]).length,20);assert(!flat.includes('sales-inspector'));assert(!flat.includes('İş emri oluştur'));assert(flat.includes('Üretim / İlerleme'));assert(!flat.includes('NaN'));assert(flat.includes('Sütunlar'));assert.equal((flat.match(/coverage-resize/g)??[]).length,12);assert(flat.includes('coverage-track'));assert(!flat.includes('<colgroup>'));assert(!flat.includes('sales-customer-group'));
console.log('PASS: coverage-line order cards, complete quantities and real progress; twelve filters/resizers retained; no customer heading repetition');
}finally{await server.close()}
