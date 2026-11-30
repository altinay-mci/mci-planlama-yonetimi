import type {PlanningItem} from '@mci/core';

export async function readMikroPurchasedCodes(read:(sql:string)=>Promise<any[]>):Promise<string[]>{
 const columns=await read("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=N'dbo' AND TABLE_NAME=N'STOKLAR_USER' AND COLUMN_NAME IN(N'Record_uid',N'Uretici_Tipi')");
 if(!['Record_uid','Uretici_Tipi'].every(name=>columns.some(c=>c.COLUMN_NAME===name)))return [];
 const where="s.sto_iptal=0 AND s.sto_cins IN(3,4) AND EXISTS(SELECT 1 FROM dbo.STOKLAR_USER u WHERE u.Record_uid=s.sto_Guid AND LTRIM(RTRIM(u.Uretici_Tipi))=N'İthal Ürün')";
 const count=Number((await read('SELECT COUNT_BIG(*) n FROM dbo.STOKLAR s WHERE '+where))[0]?.n);
 if(!Number.isSafeInteger(count)||count<0||count>300000)throw Error('İthal ürün kaynağının hacmi doğrulanamadı.');
 const codes:string[]=[];
 for(let offset=0;offset<count;offset+=1000){const rows=await read('SELECT s.sto_kod code FROM dbo.STOKLAR s WHERE '+where+' ORDER BY s.sto_Guid OFFSET '+offset+' ROWS FETCH NEXT 1000 ROWS ONLY');if(rows.length!==Math.min(1000,count-offset))throw Error('İthal ürün bilgileri okuma sırasında değişti. Yenileyin.');codes.push(...rows.map(r=>String(r.code)))}
 return codes;
}
const recipeIssues=new Set(['Asıl reçete eksik.','Reçete birim dönüşümü gerekli.','Geçersiz reçete katsayısı.','Koşullu/fireli/özel reçete kontrolü gerekli.']);
export function applyImportedPlanning(items:PlanningItem[],imported:Set<string>):PlanningItem[]{
 const byCode=new Map(items.map(i=>[i.code,i])),purchased=new Set(items.filter(i=>i.stage==='semi'&&imported.has(i.code)).map(i=>i.code));
 for(const i of items)if(i.stage==='finished'&&imported.has(i.code))for(const b of i.bom)if(byCode.get(b.code)?.stage==='semi')purchased.add(b.code);
 return items.map(i=>purchased.has(i.code)?{...i,imported:true,procurementType:'purchased',bom:[],issues:i.issues.filter(issue=>!recipeIssues.has(issue))}:i.stage==='finished'&&imported.has(i.code)?{...i,imported:true,procurementType:'manufactured',issues:i.issues.map(issue=>issue==='Asıl reçete eksik.'?'İthal yarı mamul stok kartı ve mamul kaplama bağlantısı oluşturulmalı.':issue)}:i);
}
