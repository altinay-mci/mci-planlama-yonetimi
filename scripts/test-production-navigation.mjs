import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createServer}=await import(pathToFileURL(require.resolve('vite')).href);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:fileURLToPath(new URL('../apps/web',import.meta.url)),server:{middlewareMode:true},appType:'custom'});
let page='products';globalThis.sessionStorage={getItem(key){return key==='mci:view:v1:local:page'?JSON.stringify(page):null},setItem(){}};
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(){return null},setItem(){}}});
globalThis.document={documentElement:{dataset:{},style:{setProperty(){}}},querySelector(){return null}};
try{
 const {default:App,Algorithms}=await server.ssrLoadModule('/src/App.tsx');
 for(page of ['products','planning','product-tree','actions','work-orders','operation-waiting','production-references','generate','schemes']){
  const html=renderToStaticMarkup(React.createElement(App));const side=html.match(/<aside class="sidebar">([\s\S]*?)<\/aside>/)?.[1]??'';
  assert(side.includes('Üretim Planlama'));assert(!side.includes('>Üretim tanımları</button>'));assert(!side.includes('>Algoritmalar</button>'));assert(!side.includes('>İş Emri İzleme</button>'));
  const nav=html.match(/<nav class="production-workspace-tabs"[^>]*>([\s\S]*?)<\/nav>/)?.[1]??'';
  for(const label of ['Sipariş planlama','Ürün şeması','Aksiyon panosu','İş emri izleme','Operasyon bekleme listesi','Ürünler','Ürün oluştur','Üretim tanımları'])assert(nav.includes(label),page+': '+label);
  assert.equal((nav.match(/aria-current="page"/g)??[]).length,1,page);
  const ordered=['Ürünler','Ürün oluştur','Üretim tanımları','Ürün şeması','Sipariş planlama','İş emri izleme','Operasyon bekleme listesi','Aksiyon panosu'];for(let i=1;i<ordered.length;i++)assert(nav.indexOf('>'+ordered[i-1]+'</button>')<nav.indexOf('>'+ordered[i]+'</button>'));assert(!side.includes('ÜRETİM PLANLAMA'));
  assert.equal(html.includes('algorithm-inline panel'),page==='generate'||page==='schemes');assert(!html.includes('production-create-tabs'));
 }
 const configs=JSON.parse(readFileSync(new URL('../packages/core/src/schemes.json',import.meta.url),'utf8'));const meta={schemes:configs.map((config,i)=>({id:'test-'+i,groupId:'test-'+i,version:1,name:config.name,active:true,config,createdAt:''}))};
 const html=renderToStaticMarkup(React.createElement(Algorithms,{meta,api:async()=>{},connected:true,role:'planlama',notify(){},refresh(){}}));
 assert(html.includes('algorithm-simple-list'));assert(!html.includes('scheme-card'));assert(html.includes('Kuralları düzenle'));assert(html.includes('Yeni algoritma'));assert(html.includes('Mevcut ürünlerin kodları ve adları değişmez'));
 for(const scheme of meta.schemes.filter(s=>s.active&&!s.config.sourceOnly))assert(html.includes(scheme.name.replaceAll('&','&amp;')));
 console.log('PASS: nine production pages share eight tabs, one active tab; old sidebar entries removed; algorithms nested in product creation; active rules retained in compact list.');
}finally{delete globalThis.sessionStorage;delete globalThis.localStorage;delete globalThis.document;await server.close()}
