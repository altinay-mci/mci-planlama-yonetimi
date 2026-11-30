import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import {readFile} from 'node:fs/promises';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),{createServer}=await import(pathToFileURL(require.resolve('vite')).href),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:'apps/web',server:{middlewareMode:true},appType:'custom'});
try{const {default:Library}=await server.ssrLoadModule('/src/ProductLibrary.tsx'),{default:Form}=await server.ssrLoadModule('/src/NewStockCard.tsx');
const props={enabled:true,role:'planlama',api:async()=>{},notify:()=>{},onRoleChange:()=>{},openProduct:()=>{},onCreateFinished:()=>{},children:React.createElement('p',null,'Mamul listesi')};
const html=renderToStaticMarkup(React.createElement(Library,props));for(const name of ['Mamul stok kartı aç','Yarı mamul stok kartı aç','Blank stok kartı aç','Mamul listesi'])assert(html.includes(name),name);
for(const stage of ['semi','blank']){const html=renderToStaticMarkup(React.createElement(Form,{stage,api:async()=>{throw Error('No SSR writes')},close:()=>{},saved:()=>{}}));assert(html.includes('Stok kodu'));assert(html.includes('Stok adı'));assert(html.includes('ADET'));assert(html.includes('role="dialog"'));assert(!html.includes('Mamul stok kartı'));}
const app=await readFile('apps/web/src/App.tsx','utf8');assert(app.includes("onCreateFinished={()=>navigate('generate')}"));console.log('PASS: separate creation buttons, fixed semi/blank form stages, no automatic Mikro writes; finished card uses existing generator.');
}finally{await server.close()}
