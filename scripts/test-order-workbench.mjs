import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createServer}=await import(pathToFileURL(require.resolve('vite')).href);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:fileURLToPath(new URL('../apps/web',import.meta.url)),server:{middlewareMode:true},appType:'custom'});
try{
 const {default:OrderWorkbench,OrderWorkbenchDetails,OrderDetailDrawer}=await server.ssrLoadModule('/src/OrderWorkbench.tsx');
 const {default:RequestConnections}=await server.ssrLoadModule('/src/RequestConnections.tsx');
 const connectionsHtml=renderToStaticMarkup(React.createElement(RequestConnections,{rows:[{id:'1',series:'MCI',number:11,job:'ACTIVE-JOB',status:1,quantity:100,planned:100},{id:'2',series:'MCI',number:12,job:'CLOSED-JOB',status:2},{id:'3',series:'MCI',number:13,closed:true},{id:'4',series:'MCI',number:14,job:'PLANNED-JOB',status:0,quantity:50,planned:50}],api:async()=>{},disabled:false,materialsReady:true,onResume:()=>{}}));
 assert(connectionsHtml.includes('ACTIVE-JOB'));assert(connectionsHtml.includes('PLANNED-JOB'));assert(!connectionsHtml.includes('CLOSED-JOB'));assert(!connectionsHtml.includes('MCI 13'));assert(connectionsHtml.includes('PDF indir'));
 const {default:PlanningActionSources}=await server.ssrLoadModule('/src/PlanningActionSources.tsx');
 const sourceHtml=renderToStaticMarkup(React.createElement(PlanningActionSources,{entry:{sources:[{kind:'job',id:'J',number:'0000837 0005',code:'180677532150005',quantity:23,net:23,due:'2026-11-20'}]},onJob:()=>{}}));
 assert(sourceHtml.includes('0000837 0005 iş emri operasyonları ve fişleri'));assert(sourceHtml.includes('<button'));assert(sourceHtml.includes('23 adet'));assert(!sourceHtml.includes('0 bağlı sipariş'));
 const {default:RequestMaterialSelection}=await server.ssrLoadModule('/src/RequestMaterialSelection.tsx');
 const materialHtml=renderToStaticMarkup(React.createElement(RequestMaterialSelection,{data:{revision:'test',groups:[{recipeId:'r',line:1,options:[{option:1,code:'B-S705-Ø8,8',name:'Alternatif',perUnit:0.05273009,unitName:'KİLOGRAM',valid:true}]}]},choices:{r:1},onChange:()=>{},quantity:420,disabled:false}));
 assert(materialHtml.includes('52,73009'));assert(materialHtml.includes('22.146,6378'));assert(materialHtml.includes('B-S705-Ø8,8'));
 const {normalizePlanningSnapshot}=await server.ssrLoadModule('/src/planning-snapshot.ts');
 const {stageEntries,compactStage,controlReasons}=await server.ssrLoadModule('/src/order-workbench-model.ts');
 const missingRecipe={item:{code:'TEST-BL',issues:['Asıl reçete eksik.']},row:{issues:['Asıl reçete eksik.']},state:'control',proposal:0,incoming:5};
 assert.deepEqual(compactStage([missingRecipe]).reasons,['TEST-BL: Asıl reçete eksik.']);
 assert.equal(controlReasons({...missingRecipe,row:{issues:[]}})[0],'Asıl reçete eksik.');
 assert(controlReasons({...missingRecipe,item:{issues:[]},row:{issues:[]}})[0].includes('üretim önerisi hesaplanamadı'));
 assert.deepEqual(controlReasons({...missingRecipe,item:{issues:[]},row:{issues:[]},state:'covered'}),[]);
 const {orderPlanCodes}=await server.ssrLoadModule('/src/order-status.ts');
 const source=normalizePlanningSnapshot(JSON.parse(await fs.readFile('.local/planning/last-read.json','utf8')));
 const {groupPlanningOrders}=await server.ssrLoadModule('/src/order-groups.ts');
 const openGroups=Object.fromEntries(groupPlanningOrders(source.orders,new Map()).map(g=>[g.key,true]));
 globalThis.sessionStorage={getItem:key=>key.endsWith(':planning.orderGroups.open')?JSON.stringify(openGroups):null};
 const keys=['order','product','remaining','finished','semi','blank'];
 for(const o of source.orders){for(const stage of ['finished','semi','blank']){const entries=stageEntries(o,stage,source.items,source.rows,orderPlanCodes(source.rows,source.items,o));const compact=compactStage(entries);assert(Number.isFinite(compact.proposal));assert(Number.isFinite(compact.incoming));for(const e of entries){assert.equal(e.net,e.allocations.reduce((n,a)=>n+a.net,0));assert.equal(e.proposal,e.allocations.reduce((n,a)=>n+a.proposal,0))}}}
 for(const selected of [source.orders[0].id,source.orders.find(o=>source.items.find(i=>i.code===o.code)?.bom.length)?.id??'']){
 const html=renderToStaticMarkup(React.createElement(OrderWorkbench,{page:1,onPage:()=>{},api:async()=>{},items:source.items,rows:source.rows,orders:source.orders,readAt:source.readAt,selected,onSelect:()=>{},filters:Object.fromEntries(keys.map(k=>[k,k])),q:'',onSearch:()=>{},productionOnly:false,onProductionOnly:()=>{},amounts:{},onAmount:()=>{},busy:false,onCreate:()=>{},onIncoming:()=>{}}));
 assert(html.includes('workbench-table-scroll'));assert(!html.includes('Seçilen siparişin üretim detayı'));assert(!html.includes('wb-drawer-backdrop'));assert(html.includes('wb-stock-share'));assert(html.includes('Yarı mamul üretimi'));assert(html.includes('Planlama bekleyen'));assert.equal((html.match(/scope="col"/g)??[]).length,8*Object.keys(openGroups).length);assert.equal((html.match(/aria-selected=/g)??[]).length,source.orders.length);assert(!html.includes('NaN'));assert(!html.includes('order-detail-overlay'));
 }
 const order=source.orders.find(o=>source.items.find(i=>i.code===o.code)?.bom.length)??source.orders[0];
 const p={page:1,onPage:()=>{},api:async()=>{},items:source.items,rows:source.rows,orders:source.orders,readAt:source.readAt,selected:order.id,onSelect:()=>{},filters:Object.fromEntries(keys.map(k=>[k,k])),q:'',onSearch:()=>{},productionOnly:false,onProductionOnly:()=>{},amounts:{},onAmount:()=>{},busy:false,onCreate:()=>{},onIncoming:()=>{}};
 const details=Object.fromEntries(['finished','semi','blank'].map(stage=>[stage,stageEntries(order,stage,source.items,source.rows,orderPlanCodes(source.rows,source.items,order))]));
 const drawer=renderToStaticMarkup(React.createElement(OrderDetailDrawer,{onClose:()=>{}},React.createElement(OrderWorkbenchDetails,{p,selected:order,details})));
 assert(drawer.includes('role="dialog"'));assert(drawer.includes('aria-modal="true"'));assert(drawer.includes('Seçilen siparişin üretim detayı'));assert(drawer.includes('Sipariş ayrıntılarını kapat'));assert(drawer.includes('Sipariş notu'));assert(drawer.includes('Üretim adedi'));assert(drawer.includes('wb-stage-columns'));assert(!drawer.includes('NaN'));
 console.log('PASS: real order allocation unchanged; grouped rows, eight reference columns and assigned/physical stock values; no permanent detail below table; detail content retains quantities, notes and production actions.');

}finally{delete globalThis.sessionStorage;await server.close()}
