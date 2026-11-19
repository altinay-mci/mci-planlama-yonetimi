import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {mikroTestClient,sqlText} from './mikro-test-client.mjs';
const digest=v=>createHash('sha256').update(v).digest('hex');
const c=await mikroTestClient();assert.equal(c.settings.firmCode,'SBACNC_TEST');
const startIndex=Number(process.argv.find(a=>a.startsWith('--from='))?.slice(7)??0);assert(Number.isSafeInteger(startIndex)&&startIndex>=0);const suffix=startIndex?'worker-'+startIndex+'-':'';
const apply=process.argv.includes('--apply'),planPath=process.argv.find(a=>a.startsWith('--plan='))?.slice(7);
const depots=await c.read('SELECT dep_no,dep_adi FROM dbo.DEPOLAR WHERE dep_iptal=0');
assert.match(depots.find(d=>d.dep_no===5)?.dep_adi??'',/Yarı Mam[uü]l Depo/i);assert.match(depots.find(d=>d.dep_no===6)?.dep_adi??'',/^Mam[uü]l Depo$/i);
const query="SELECT u.*,s.sto_cins mci_stockKind,s.sto_isim mci_stockName,s.sto_iptal mci_stockCancelled FROM dbo.URUNLER u JOIN dbo.STOKLAR s ON s.sto_kod=u.uru_stok_kod WHERE u.uru_iptal=0 AND s.sto_iptal=0 AND s.sto_cins IN (3,4)";
if(!apply){
 const before=[];let last='';for(;;){const batch=await c.read(query.replace('SELECT u.*','SELECT TOP 500 u.*')+` AND u.uru_stok_kod>${sqlText(last)} ORDER BY u.uru_stok_kod`);if(!batch.length)break;before.push(...batch);last=batch.at(-1).uru_stok_kod;if(before.length%2500===0)console.log(JSON.stringify({backupRows:before.length}));}assert(before.length>0);
 const ids=new Set(),codes=new Set();for(const r of before){assert(r.uru_Guid&&r.uru_stok_kod);assert(!ids.has(r.uru_Guid));assert(!codes.has(r.uru_stok_kod));ids.add(r.uru_Guid);codes.add(r.uru_stok_kod)}
 const stamp=new Date().toISOString().replace(/[:.]/g,'-');const dir=resolve('.local/mikro-api/depot-repair',stamp);await mkdir(dir,{recursive:true});
 const bytes=JSON.stringify({firm:'SBACNC_TEST',at:new Date().toISOString(),depots,before},null,2);await writeFile(dir+'/before.json',bytes);
 const changes=before.filter(r=>Number(r.uru_ongorulendepo)!==(Number(r.mci_stockKind)===4?6:5)).map(r=>({id:r.uru_Guid,code:r.uru_stok_kod,kind:Number(r.mci_stockKind),before:Number(r.uru_ongorulendepo),after:Number(r.mci_stockKind)===4?6:5}));
 const plan={firm:'SBACNC_TEST',backup:'before.json',backupSha256:digest(bytes),changes,total:before.length,alreadyCorrect:before.length-changes.length,counts:{finished:before.filter(r=>Number(r.mci_stockKind)===4).length,blankAndSemi:before.filter(r=>Number(r.mci_stockKind)===3).length}};
 await writeFile(dir+'/plan.json',JSON.stringify(plan,null,2));console.log(JSON.stringify({plan:dir+'/plan.json',total:plan.total,alreadyCorrect:plan.alreadyCorrect,toUpdate:changes.length,counts:plan.counts,preview:changes.slice(0,3)},null,2));
}else{
 assert(planPath,'--plan required');const path=resolve(planPath),dir=resolve(path,'..');const plan=JSON.parse(await readFile(path,'utf8'));assert.equal(plan.firm,'SBACNC_TEST');const bytes=await readFile(dir+'/before.json','utf8');assert.equal(digest(bytes),plan.backupSha256);const backup=JSON.parse(bytes);assert.equal(backup.firm,'SBACNC_TEST');
 if(startIndex)plan.changes=plan.changes.slice(startIndex);
 const allowedAudit=new Set(['uru_lastup_date','uru_lastup_user','uru_checksum','uru_degisti']);
 let verified=0,updated=0;const results=[];
 for(let offset=0;offset<plan.changes.length;){
  // First record is a canary; subsequent writes update at most 100 GUIDs per call.
  const batch=plan.changes.slice(offset,offset+(offset===0?1:100));
  const current=await c.read(`SELECT u.* FROM dbo.URUNLER u WHERE u.uru_stok_kod IN (${batch.map(x=>sqlText(x.code)).join(',')})`);
  const todo=batch.filter(change=>{const r=current.find(r=>r.uru_Guid===change.id&&r.uru_stok_kod===change.code);assert(r&&!r.uru_iptal,change.code+': record changed');assert([change.before,change.after].includes(Number(r.uru_ongorulendepo)),change.code+': depot changed concurrently');return Number(r.uru_ongorulendepo)!==change.after});
  if(todo.length){await c.call('KayitKaydetV2',{Tablo:[{No:'63',KayitTipi:'1'}],Kayit:todo.map(x=>({uru_Guid:x.id,uru_stok_kod:x.code,uru_ongorulendepo:x.after}))});updated+=todo.length;}
  const after=await c.read(`SELECT u.* FROM dbo.URUNLER u WHERE u.uru_stok_kod IN (${batch.map(x=>sqlText(x.code)).join(',')})`);
  for(const change of batch){const r=after.find(r=>r.uru_Guid===change.id&&r.uru_stok_kod===change.code),old=current.find(r=>r.uru_Guid===change.id);assert(r&&Number(r.uru_ongorulendepo)===change.after,change.code+': readback failed');for(const [field,value]of Object.entries(old)){if(field==='uru_ongorulendepo'||allowedAudit.has(field))continue;assert.deepEqual(r[field],value,change.code+': unexpected field changed: '+field)}results.push({code:change.code,depot:Number(r.uru_ongorulendepo)});}
  verified+=batch.length;await writeFile(dir+'/'+suffix+'progress.json',JSON.stringify({updated,verified,results},null,2));
  offset+=batch.length;
  if(verified%1000<100||verified===plan.changes.length)console.log(JSON.stringify({verified,total:plan.changes.length,updated}));
 }
 const final=await c.read(query.replace('u.*,s.sto_cins mci_stockKind,s.sto_isim mci_stockName,s.sto_iptal mci_stockCancelled','u.uru_Guid,u.uru_stok_kod,u.uru_ongorulendepo,s.sto_cins mci_stockKind'));const wrong=final.filter(r=>Number(r.uru_ongorulendepo)!==(Number(r.mci_stockKind)===4?6:5));await writeFile(dir+'/'+suffix+'after.json',JSON.stringify({at:new Date().toISOString(),rows:final},null,2));if(!startIndex)assert.equal(wrong.length,0,'Some definitions still have wrong depot');const report={firm:'SBACNC_TEST',updated,verified,total:final.length,remainingWrong:wrong.length,counts:plan.counts};await writeFile(dir+'/'+suffix+'result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
