import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {fileURLToPath,pathToFileURL} from 'node:url';
import {salesColumns} from '../packages/core/dist/sales-view-preferences.js';
const require=createRequire(new URL('../apps/web/package.json',import.meta.url)),{createServer}=await import(pathToFileURL(require.resolve('vite')).href),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const server=await createServer({root:fileURLToPath(new URL('../apps/web',import.meta.url)),server:{middlewareMode:true},appType:'custom'});
try{
const f=await server.ssrLoadModule('/src/sales-column-filters.ts'),{default:Table}=await server.ssrLoadModule('/src/SalesOrderTable.tsx'),{default:Operations}=await server.ssrLoadModule('/src/SalesOperations.tsx'),{SalesFasonCell,SalesProductionCell}=await server.ssrLoadModule('/src/SalesSupplyCells.tsx');
const source=(id,allocated,departures=[])=>({id,code:id,allocated,quantity:allocated,kind:'Fason iş emri',departures});
const departure={id:'D',job:'FJ',date:'2026-11-01',days:99,quantity:3,unit:'ADET',contractorName:'Firma'};
const make=(id,n,ready,semi,fason,producing,state,due)=>({order:{id,number:id,code:'SKU-'+id,customer:id==='A'?'120.01 · ALFA':'BETA '+id,quantity:n,delivered:id==='A'?0:id==='B'?5:1,remaining:id==='A'?7:id==='B'?15:1,date:'2026-11-01',due},product:{name:'Ürün '+id,stock:100,shortCode:id},ready,semiStock:semi,semiAvailable:semi,uncoatedUsed:0,uncoatedStock:[],semi:[],fason,fasonSources:fason?[source('FJ'+id,fason,id==='A'?[departure]:[])]:[],production:[{...source('PJ'+id,producing),kind:'Açık iş emri',code:'S'+id,status:id==='C'?0:1}],producing,state,issues:[]});
const rows=[make('A',10,5,2,3,10,'fason','2026-11-10'),make('B',20,0,7,0,20,'production','2026-11-20'),make('C',2,2,0,7,5,'planned','2026-11-30')];
const {salesCustomerGroups}=await server.ssrLoadModule('/src/sales-order-model.ts');
const groupedRows=[...rows.map((e,n)=>({...e,order:{...e.order,customer:(n===1?'120.02':'120.01')+' · AYNI UNVAN'}}))];
const groups=salesCustomerGroups(groupedRows);assert.equal(groups.length,2);assert.deepEqual(groups[0].rows.map(e=>e.order.id),['A','C']);assert.equal(groups[0].code,'120.01');assert.equal(groupedRows[1].order.id,'B');
const progress=new Map([['PJA\0SA',{progress:{percent:50},currentOperation:'Kanal açma',operations:[{operation:'FG',percent:100},{operation:'TG',percent:0}]}],['PJB\0SB',{progress:{percent:0},currentOperation:'Taşlama',operations:[{operation:'CG',percent:0}]}]]);
// The strings above must use the same NUL separator as the live progress map.
const jobs=new Map([...progress].map(([k,v])=>[k.replace('\\0','\0'),v]));
const today='2026-11-18',apply=(filter=f.emptySalesFilters(),sort={key:null,direction:'asc'})=>f.filterSalesRows(rows,filter,sort,jobs,today).map(r=>r.order.id);
assert(f.validSalesFilters(f.emptySalesFilters()));assert(!f.validSalesFilters({values:{unknown:['x']},ranges:{}}));
for(const col of salesColumns){const filter=f.emptySalesFilters();filter.values[col.id]=[f.salesFilterCell(rows[0],col.id,jobs,today).key];assert.deepEqual(apply(filter),['A'],col.id);}
let filter=f.emptySalesFilters();filter.values.customer=['ALFA','BETA B'];assert.deepEqual(apply(filter),['A','B']);filter.values.status=['production'];assert.deepEqual(apply(filter),['B']);filter.values.customer=[];assert.deepEqual(apply(filter),[]);
filter=f.emptySalesFilters();filter.ranges.quantity={min:'2,5',max:'15'};assert.deepEqual(apply(filter),['A']);filter.ranges.quantity={min:'invalid',max:''};assert.deepEqual(apply(filter),[]);
assert.deepEqual(apply(f.emptySalesFilters(),{key:'quantity',direction:'asc'}),['C','A','B']);assert.deepEqual(rows.map(r=>r.order.id),['A','B','C']);
assert.equal(f.departureDays('2026-11-01',today),17);assert.equal(f.departureDays(today,today),0);assert.equal(f.departureDays('2026-11-19',today),null);assert.equal(f.departureDays('2026-02-31',today),null);
filter=f.emptySalesFilters();filter.departureFrom='2026-11-01';filter.departureTo='2026-11-01';filter.days={min:'17',max:'17'};assert.deepEqual(apply(filter),['A']);
const ds=f.salesDepartures({...rows[0],fasonSources:[source('FJA',3,[departure,departure])]},today);assert.equal(ds.length,1);assert.equal(ds[0].days,17);
const mixed={...rows[0],fasonSources:[source('FJA',3,[departure,{...departure,id:'D2',date:'2026-11-17'}])]};filter.departureFrom='2026-11-17';filter.departureTo='2026-11-17';assert.equal(f.filterSalesRows([mixed],filter,{key:null,direction:'asc'},jobs,today).length,0);
assert.equal(f.salesProgress(rows[0],jobs),50);assert.equal(f.salesProgress(rows[1],jobs),0);assert.equal(f.salesProgress(rows[2],jobs),null);
filter=f.emptySalesFilters();filter.percent={min:'0',max:'0'};assert.deepEqual(apply(filter),['B']);filter.percent={min:'30,5',max:'60'};assert.deepEqual(apply(filter),['A']);filter.percent={min:'',max:''};filter.operations=['Taşlama'];assert.deepEqual(apply(filter),['B']);
const shipment=renderToStaticMarkup(React.createElement(SalesFasonCell,{entry:rows[0],today,onJob(){}}));assert(shipment.includes('01.11.2026'));assert(shipment.includes('17 gün'));assert(!shipment.includes('99 gün'));
const pending=renderToStaticMarkup(React.createElement(SalesFasonCell,{entry:rows[2],today,onJob(){}}));assert(pending.includes('Sevk bekliyor'));assert(!pending.includes(' gün'));
const produced=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[0],progress:jobs,loading:false,onJob(){}}));assert(produced.includes('%50'));assert(produced.includes('%100'));assert(produced.includes('FG'));assert(produced.includes('10 '));
const planned=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[2],progress:jobs,loading:false,onJob(){}}));assert(planned.includes('Planlanan iş emri'));assert(!planned.includes('%0'));
const completedJobs=new Map([['PJA\0SA',{progress:{percent:100,stage:'Operasyonlar tamamlandı'},currentOperation:null,operations:[{operation:'FG',percent:100}]}]]);
const completed=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[0],progress:completedJobs,loading:false,onJob(){}}));assert(completed.includes('Operasyonlar tamamlandı'));assert(completed.includes('%100'));assert(!completed.includes('Operasyon verisi alınamadı'));
const connection=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[0],progress:new Map(),loading:false,error:'Mikro yanıtı alınamadı',onJob(){}}));assert(connection.includes('Mikro’dan güncel operasyon bilgisi okunamadı'));assert(!connection.includes('%0'));assert(!connection.includes('class="sales-production-track"'));
const missing=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[0],progress:new Map(),loading:false,onJob(){}}));assert(missing.includes('Bu iş emrinin operasyon özeti bulunamadı'));assert(!missing.includes('Mikro’dan güncel operasyon bilgisi okunamadı'));
const stale=renderToStaticMarkup(React.createElement(SalesProductionCell,{entry:rows[0],progress:jobs,loading:false,error:'Mikro yanıtı alınamadı',onJob(){}}));assert(stale.includes('Son okunan ilerleme'));assert(stale.includes('%50'));
const all=Array.from({length:51},(_,i)=>({...rows[i%3],order:{...rows[i%3].order,id:'ROW'+i,number:'ORDER-'+i}}));const html=renderToStaticMarkup(React.createElement(Table,{api:async()=>({}),rows:all,selected:all[0],onSelect(){},onJob(){},progress:jobs,progressBusy:false}));assert.equal((html.match(/role="listitem"/g)??[]).length,51);assert.equal((html.match(/sütun filtresi/g)??[]).length,12);assert(html.includes('ORDER-50'));assert(html.includes('Ekrana sığdır'));assert(html.includes('sales-operation-pills'));
const screen=renderToStaticMarkup(React.createElement(Operations,{api:async()=>({})}));assert(!screen.includes('Önceki'));assert(!screen.includes('Sonraki'));assert(!screen.includes('library-pagination'));
console.log('PASS: 12 Excel-style column filters, OR/AND, select-none, numeric and percent ranges, chronological/age filters, operation filter, zero vs unknown progress, fresh departure age, no shipment date invented, 51 rows without pagination, visible operation percentages.');
}finally{await server.close()}
