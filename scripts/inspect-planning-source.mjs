import {mikroTestClient} from './mikro-test-client.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
const c=await mikroTestClient();
const rows=await c.read("SELECT TABLE_NAME,COLUMN_NAME,DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME IN ('SIPARISLER','ISEMIRLERI','URETIM_MALZEME_PLANLAMA','URUNLER','URUN_RECETELERI','STOKLAR','STOK_HAREKETLERI') ORDER BY TABLE_NAME,ORDINAL_POSITION");
await mkdir('.local/planning',{recursive:true});await writeFile('.local/planning/schema.json',JSON.stringify(rows,null,2));
for(const t of [...new Set(rows.map(r=>r.TABLE_NAME))])console.log(t,rows.filter(r=>r.TABLE_NAME===t).map(r=>r.COLUMN_NAME).join(','));
