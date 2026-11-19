import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from '../apps/web/node_modules/vite/dist/node/index.js';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:'apps/web',ssr:{external:['react','react-dom','react/jsx-runtime']},server:{middlewareMode:true},appType:'custom'});
try{
 const {default:List}=await server.ssrLoadModule('/src/OperationPlaceList.tsx');
 const refs={operations:[],groups:[{code:'T',name:'Diş açma grubu',groups:[]}],workCenters:[{code:'C1',name:'Taşlama makinesi',groups:[]}]};
 const items=[{id:'group',label:'OLD DETAIL LABEL',workCenterType:'group',workCenterCode:'T',baselineHash:'baseline',mikroSync:{}},{id:'center',label:'SECOND OLD LABEL',workCenterType:'center',workCenterCode:'C1',baselineHash:'baseline',pendingFields:{Opd_Oncelik:2}}];
 const html=renderToStaticMarkup(React.createElement(List,{items,refs,selectedId:'center',disabled:false,onEdit(){},onRetry(){},onDelete(){}}));
 assert(html.includes('İş merkezi grubu · T · Diş açma grubu'));assert(html.includes('İş merkezi · C1 · Taşlama makinesi'));assert(html.includes('Düzenleniyor'));assert(html.includes('Mikro aktarımı bekliyor'));assert(html.includes('Mikro’da kayıtlı'));
 assert(!html.includes('OLD LABEL'));assert(!html.includes('OLD DETAIL LABEL'));assert(!html.includes('<select'));assert(!html.includes('Detay adı'));
 const empty=renderToStaticMarkup(React.createElement(List,{items:[],refs,disabled:false,onEdit(){},onRetry(){},onDelete(){}}));assert(empty.includes('İş merkezi veya iş merkezi grubu'));
 console.log('PASS: direct centers and groups display by real code/name, legacy detail labels and selector omitted, pending state and empty operation handled.');
}finally{await server.close()}
