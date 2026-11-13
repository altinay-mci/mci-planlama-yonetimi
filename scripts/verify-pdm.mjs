import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {buildPdmPlan} from './pdm-model.mjs';
const source=JSON.parse(readFileSync('.local/pdm-extract.json','utf8'));const plan=buildPdmPlan(source);
const diameterCorrection=existsSync('.local/pdm-diameter-result.json')?JSON.parse(readFileSync('.local/pdm-diameter-result.json','utf8')):null;
const {default:data}=await import('../apps/api/dist/database.js');
const {ProductEntity}=await import('../apps/api/dist/entities.js');
try{
  await data.initialize();
  const rows=await data.manager.find(ProductEntity);
  const imported=rows.filter(row=>JSON.parse(row.dataJson).source?.hash===source.sha256);
  assert.equal(imported.length,plan.products.length);
  const byCode=new Map(imported.map(row=>[row.code,row]));
  for(const expected of plan.products){
    const actual=byCode.get(expected.code);assert.ok(actual,expected.code);const d=JSON.parse(actual.dataJson);
    assert.equal(actual.nameTr,expected.details.nameTr);assert.equal(actual.nameEn,expected.details.nameEn);
    const corrected=diameterCorrection&&expected.details.diameterCode==='2,5.000';
    assert.equal(actual.identityKey,expected.identityKey);assert.equal(d.articleCode,expected.details.articleCode);assert.equal(d.shortCode,expected.details.shortCode);assert.equal(d.orderCode,corrected?`${expected.details.shortCode} 2.500`:expected.details.orderCode);assert.equal(d.diameterCode,corrected?'2.500':expected.details.diameterCode);
    assert.deepEqual(d.source.values,expected.details.source.values);assert.deepEqual(d.technical,expected.details.technical);
  }
  console.log(`PASS ${imported.length} kaynak satiri: 41 ham alan, adlar, kodlar, kimlik ve teknik olculer eslesiyor.`);
  assert.equal(createHash('sha256').update(readFileSync(source.sourcePath)).digest('hex'),diameterCorrection?.afterHash??source.sha256);
  console.log('PASS Excel SHA-256 onayli son surumle eslesiyor.');
  const response=await fetch('http://127.0.0.1:3100/api/reports/pdm');assert.equal(response.status,200);const report=await response.json();
  assert.equal(report.sharedCodes.length,2);assert.equal(report.sharedCodes.reduce((n,g)=>n+g.count,0),20);assert.equal(report.familyConflicts.length,10);assert.equal(report.familyConflicts.reduce((n,g)=>n+g.count,0),104);assert.equal(report.affectedProducts,124);
  assert.deepEqual(report.sharedCodes.map(g=>g.shortCode),['6060','6061']);
  console.log('PASS Canli kontrol raporu: 2 paylasilan kisa kod/20 urun; 10 aile/104 urun; 124 ayri kayit.');
  const metadata=await (await fetch('http://127.0.0.1:3100/api/metadata')).json();assert.equal(metadata.importedProducts,true);assert.equal(metadata.importedCount,plan.products.length);
  const scheme=metadata.schemes.find(s=>s.active&&s.config.threadSystem==='M');
  const group={schemeId:scheme.id,kind:'standard',selections:{series:['6'],flute:['6'],coating:['0'],form:['2'],blank:['1'],tolerance:['04']},diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
  const headers={'Content-Type':'application/json','x-pilot-role':'planlama'};
  const preview=await (await fetch('http://127.0.0.1:3100/api/generation/preview',{method:'POST',headers,body:JSON.stringify({groups:[group]})})).json();assert.equal(preview.blocked,true);assert.equal(preview.items[0].existingCode,'180667021040012');
  const duplicate=await fetch('http://127.0.0.1:3100/api/generation/create',{method:'POST',headers,body:JSON.stringify({groups:[group],requestId:randomUUID()})});assert.equal(duplicate.status,409);
  console.log('PASS Aktarilmis urun yeni olusturmada bulunuyor; mukerrer kayit 409 ile engellendi.');
  const ExcelJS=createRequire(resolve('apps/api/package.json'))('exceljs');
  const excel=await fetch('http://127.0.0.1:3100/api/products/export?q=180746033235301&limit=1');assert.equal(excel.status,200);
  const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(Buffer.from(await excel.arrayBuffer()));
  const sheet=workbook.worksheets[0];assert.equal(sheet.rowCount,2);assert.equal(sheet.getCell('C2').value,'0980');
  const expected=plan.products.find(p=>p.code==='180746033235301');assert.equal(sheet.getCell('F2').value,expected.details.nameTr);assert.equal(sheet.getCell('AH2').value,expected.details.nameEn);
  assert.equal(sheet.getCell('D2').value,expected.details.diameterCode);
  console.log('PASS Canli Excel: eski 0980 kisa kodu, cap gosterimi ve iki dilde kaynak adlari korundu.');
}finally{if(data.isInitialized)await data.destroy();}
