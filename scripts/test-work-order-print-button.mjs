import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from '../apps/web/node_modules/vite/dist/node/index.js';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:'apps/web',ssr:{external:['react','react-dom','react/jsx-runtime']},server:{middlewareMode:true},appType:'custom'});
try{
 const {default:Button}=await server.ssrLoadModule('/src/WorkOrderPrintButton.tsx');let requests=0;
 for(const job of ['MCI0000023 0001','MCI0000020 0001']){
  const html=renderToStaticMarkup(React.createElement(Button,{job,api:async()=>{requests++;throw Error('No automatic read on render')}}));
  assert(html.includes('aria-label="'+job+' iş emrini yazdır"'));assert(html.includes('İş emrini yazdır'));assert(!html.includes('<dialog'));
 }
 assert.equal(requests,0);console.log('PASS: print action bound to selected job; opening/rendering the monitor does not print or request a PDF automatically.');
}finally{await server.close()}
