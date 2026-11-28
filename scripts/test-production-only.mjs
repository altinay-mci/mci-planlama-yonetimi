import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {allowedDepartment} from '../apps/api/dist/auth-policy.js';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createServer}=await import(pathToFileURL(require.resolve('vite')).href),server=await createServer({root:'apps/web',server:{middlewareMode:true},appType:'custom'});
try{
 const {canPage,defaultPage}=await server.ssrLoadModule('/src/access.tsx');
 for(const department of ['yonetim','planlama','arge','satis']){
  for(const page of ['sales-analysis','sales-operations'])assert.equal(canPage({department},page),false);
  for(const path of ['/api/management/sales-analysis','/api/management/sales-analysis/refresh','/api/view-preferences/sales-operations'])for(const method of ['GET','HEAD','POST'])assert.equal(allowedDepartment(department,method,path,{}),false);
 }
 assert.equal(defaultPage({department:'yonetim'}),'planning');assert.equal(defaultPage({department:'planlama'}),'planning');assert.equal(defaultPage({department:'arge'}),'products');
 assert(!canPage({department:'satis'},'planning'));assert(!allowedDepartment('satis','GET','/api/planning',{}));assert(allowedDepartment('planlama','GET','/api/planning',{}));assert(allowedDepartment('yonetim','POST','/api/auth/users',{}));
 const app=await readFile('apps/web/src/App.tsx','utf8'),main=await readFile('apps/api/src/main.ts','utf8');
 for(const word of ['ManagementSales','SalesOperations',"'sales-analysis'","'sales-operations'"])assert(!app.includes(word),word);
 for(const word of ['ManagementSalesService','ManagementSalesController','SalesViewPreferencesController'])assert(!main.includes(word),word);
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{default:App}=await server.ssrLoadModule('/src/App.tsx');
 // Appearance initializes DOM preferences; supply only that browser surface for SSR.
 globalThis.document={documentElement:{dataset:{},style:{setProperty(){}}},querySelector(){return null}};
 let html;try{html=renderToStaticMarkup(React.createElement(App))}finally{delete globalThis.document}
 assert(html.includes('Sipariş planlama'));assert(html.includes('İş emri izleme'));assert(!html.includes('Satış &amp; Sipariş Analizi'));assert(!html.includes('Satış operasyon'));
 console.log('PASS: production landing page; no sales menus/routes; sales endpoints denied to all departments; sales accounts receive no planning rights; sales collector not registered; planning and administration retained.');
}finally{await server.close()}
