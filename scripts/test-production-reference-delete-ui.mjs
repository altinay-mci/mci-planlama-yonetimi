import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createServer}=await import(pathToFileURL(require.resolve('vite')).href);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:fileURLToPath(new URL('../apps/web',import.meta.url)),server:{middlewareMode:true},appType:'custom'});
try{
const {default:Form}=await server.ssrLoadModule('/src/ProductionReferenceForm.tsx');
const refs={operations:[{code:'OP',name:'Test operation',groups:[],details:[]}],workCenters:[],groups:[],machines:[],machineGroups:[]};
const props={refs,api:async()=>{},onCatalog:()=>{},onApply:()=>{},onBusy:()=>{},onClose:()=>{}};
const html=renderToStaticMarkup(React.createElement(Form,{...props,disabled:false}));
assert(html.includes('Sil</button>'));assert(html.includes('Test operation'));assert(html.includes('Makine grup tanıtımı'));
const readonly=renderToStaticMarkup(React.createElement(Form,{...props,disabled:true}));assert(/disabled=""[^>]*><svg[^>]*[\s\S]*?Sil<\/button>/.test(readonly));
console.log('PASS: production definitions render, delete action and read-only button restriction.');
}finally{await server.close()}
