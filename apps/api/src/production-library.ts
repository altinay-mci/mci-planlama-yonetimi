import {productionOrderIds} from './product-search-sql.js';
import type {DataSource} from 'typeorm';
export async function productionLibrary(data:DataSource,stage:string,q:string,active:string,page:number){
 const base=`WITH library AS (
 SELECT p.id,p.code,p.nameTr,p.active,p.revision,p.updatedAt,p.createdAt recordedAt,'finished' stage,'ADET' unit,p.id productId,JSON_VALUE(p.dataJson,'$.orderCode') orderCode,JSON_VALUE(p.dataJson,'$.shortCode') shortCode FROM Product p
 UNION ALL
 SELECT c.id,c.code,c.nameTr,c.active,c.revision,c.updatedAt,c.updatedAt recordedAt,c.stage,c.unit,NULL productId,NULL orderCode,NULL shortCode FROM ProductionCard c WHERE c.stage IN ('blank','semi'))`;
 const where=` WHERE (@0='all' OR stage=@0) AND (@1='%%' OR code LIKE @1 ESCAPE '!' OR nameTr LIKE @1 ESCAPE '!' OR orderCode LIKE @1 ESCAPE '!' OR shortCode LIKE @1 ESCAPE '!' OR id IN(SELECT TRY_CONVERT(uniqueidentifier,[value]) FROM OPENJSON(@3))) AND (@2='all' OR active=CASE WHEN @2='active' THEN 1 ELSE 0 END)`;
 const params=[stage,'%'+q.trim().replace(/[!%_\[\]]/g,'!$&')+'%',active,q.trim()?await productionOrderIds(data,q):'[]'];
 const count=await data.query(base+' SELECT COUNT(*) total FROM library'+where,params);
 const rows=await data.query(base+' SELECT * FROM library'+where+' ORDER BY recordedAt DESC,id DESC,stage OFFSET @4 ROWS FETCH NEXT 25 ROWS ONLY',[...params,(page-1)*25]);
 return {items:rows.map((r:any)=>({...r,id:r.id.toLowerCase(),productId:r.productId?.toLowerCase()??null})),total:count[0].total,page,limit:25};
}
