import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const ExcelJS=createRequire(resolve('apps/api/package.json'))('exceljs');
const {default:data}=await import('../apps/api/dist/database.js');
try{
 await data.initialize();
 const before=await data.query("SELECT COUNT(*) AS total FROM [Product] WHERE JSON_VALUE([dataJson],'$.diameterCode')='2,5.000'");assert.equal(before[0].total,0);
 const corrected=await data.query("SELECT [id],[code],[dataJson] FROM [Product] WHERE JSON_VALUE([dataJson],'$.source.corrections[0].kind')='diameter-format'");assert.equal(corrected.length,49);
 for(const row of corrected){const d=JSON.parse(row.dataJson);assert.equal(d.diameterCode,'2.500');assert.equal(d.orderCode,`${d.shortCode} 2.500`);}
 const code='180657032080002,5';const excel=await fetch(`http://127.0.0.1:3100/api/products/export?q=${encodeURIComponent(code)}`);assert.equal(excel.status,200);
 const wb=new ExcelJS.Workbook();await wb.xlsx.load(Buffer.from(await excel.arrayBuffer()));const sheet=wb.worksheets[0];assert.equal(sheet.rowCount,2);assert.equal(sheet.getCell('A2').value,code);assert.equal(sheet.getCell('D2').value,'2.500');assert.equal(sheet.getCell('E2').value,'1262 2.500');
 console.log('PASS SQL/API/Excel ciktisi: 49 cap 2.500, bagli siparisler duzeltildi; eski gosterim yok.');
 const id=randomUUID();const request=(role)=>fetch(`http://127.0.0.1:3100/api/products/${id}`,{method:'DELETE',headers:{'Content-Type':'application/json','x-pilot-role':role},body:JSON.stringify({revision:1})});
 assert.equal((await request('arge')).status,403);assert.equal((await request('planlama')).status,404);
 console.log('PASS DELETE HTTP: Ar-Ge reddedilir, olmayan urun 404; pilot urunlerine silme uygulanmadi.');
}finally{if(data.isInitialized)await data.destroy();}
