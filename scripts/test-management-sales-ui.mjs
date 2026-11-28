import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),{createServer}=await import(pathToFileURL(require.resolve('vite')).href),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:'apps/web',server:{middlewareMode:true},appType:'custom'});
try{const {default:Screen}=await server.ssrLoadModule('/src/ManagementSales.tsx'),{canPage}=await server.ssrLoadModule('/src/access.tsx');
 for(const department of ['planlama','satis','arge'])assert.equal(canPage({department},'sales-analysis'),false);assert.equal(canPage({department:'yonetim'},'sales-analysis'),false);
 const html=renderToStaticMarkup(React.createElement(Screen,{api:async()=>{throw Error('SSR must not fetch')}}));
 for(const label of ['Yalnız yönetim','Katalog serisi','Tedarik şekli','Ana grup','Alt grup','Başlangıç tarihi','Bitiş tarihi','Satış verisi henüz yüklenmedi','15 dakikada bir'])assert(html.includes(label),label);
 assert(!html.includes('ms-metric '),'No synthetic zero totals before first collection');
 const app=await readFile('apps/web/src/App.tsx','utf8');assert(!app.includes('ManagementSales'));assert(!app.includes('SalesOperations'));
 const {default:History}=await server.ssrLoadModule('/src/HistoricalSales.tsx');
 const historical=renderToStaticMarkup(React.createElement(History,{report:{readAt:'2026-11-20T12:27:58.327Z',period:'Başlangıç tarihi kayıtlı değil',basis:'Geçmiş stok hareketleri',quantityNote:'Miktarlar ürünler arasında toplanmaz.',excluded:2,rows:[{code:'M03',name:'Örnek mamul',shortCode:'1234',quantity:58,unit:'ADET',series:'HC',kind:'Standart ürün',sourcing:'Kendi üretimimiz'}]},busy:false,error:'',onRefresh:()=>{throw Error('No refresh during SSR')}}));
 for(const label of ['Örnek mamul','Kısa kod: 1234','58','cari adres kartlarından','Başlangıç tarihi kayıtlı değil','Tutar ve adres bilgileri bağlantı bekliyor'])assert(historical.toLocaleLowerCase('tr-TR').includes(label.toLocaleLowerCase('tr-TR')),label);
 assert(!historical.includes('type="date"'),'Cumulative historical quantities must not appear date-filtered');assert(!historical.includes('Net satış tutarı'));
 console.log('PASS: sales filters and honest initial state; historical product quantities without invented money/dates/addresses; management-only navigation.');
}finally{await server.close()}
