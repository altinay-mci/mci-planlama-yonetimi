import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {MikroSqlSettingsStore,sqlSecret,sqlConnectionOptions} from '../apps/api/dist/mikro-sql-settings.js';
const dir=await mkdtemp(resolve('.local/sql-settings-test-')),file=resolve(dir,'settings.json');
const password='only-a-test-SQL-password',queries=[],options=[];let closed=0,mismatch=false,connectionFails=false;
const connect=async config=>{options.push(config);if(connectionFails)throw Error(password);return {request:()=>({query:async text=>{queries.push(text);return {recordset:[{name:mismatch?'unexpected-db':config.database}]}}}),close:async()=>{closed++;}}};
const service=new MikroSqlSettingsStore(file,sqlSecret,connect);
try{
 for(const action of [()=>service.status('arge'),()=>service.save({},'arge'),()=>service.test(0,'arge')])await assert.rejects(action,e=>e.getStatus()===403);
 const initial=await service.status('planlama');assert.equal(initial.settings.revision,0);assert.equal(initial.passwordSet,false);
 const base={...initial.settings,user:'test-user',server:'sql-server',port:1444};
 await assert.rejects(()=>service.save(base,'planlama'),/şifresini girin/);
 // Existing settings have no revision/port/TLS fields and must remain usable.
 const cipher=sqlSecret('Protect',password+'\r\n');await writeFile(file,JSON.stringify({server:'legacy-server',database:base.database,user:'legacy-user',cipher}));
 const legacy=await service.status('planlama');assert.equal(legacy.passwordSet,true);assert.equal(legacy.settings.port,1433);assert.equal(legacy.settings.encrypt,true);assert(!JSON.stringify(legacy).includes(cipher));
 let saved=await service.save(base,'planlama');assert.equal(saved.settings.revision,1);assert.equal(JSON.parse(await readFile(file,'utf8')).cipher,cipher);
 await service.assertTicket({sqlRevision:1},'planlama');await assert.rejects(()=>service.assertTicket({},'planlama'),e=>e.getStatus()===409);
 await assert.rejects(()=>service.save(base,'planlama'),e=>e.getStatus()===409);
 await assert.rejects(()=>service.test(0,'planlama'),e=>e.getStatus()===409);
 let tested=await service.test(1,'planlama');assert.equal(tested.ok,true);assert.equal(options[0].server,'sql-server');assert.equal(options[0].port,1444);assert.equal(options[0].password,password);assert.equal(closed,1);assert.deepEqual(queries,['SELECT DB_NAME() AS name']);
 saved=await service.save({...saved.settings,server:'new-server',password:'replacement-password \r\n'},'planlama');assert.equal(saved.lastTest,null);const exactPool=await service.open();await exactPool.close();assert.equal(options.at(-1).password,'replacement-password \r\n');assert.equal(JSON.parse(await readFile(file,'utf8')).passwordFormat,'exact-v1');assert(!JSON.stringify(saved).includes('replacement-password'));assert(!(await readFile(file,'utf8')).includes('replacement-password'));
 mismatch=true;tested=await service.test(2,'planlama');assert.equal(tested.ok,false);assert.equal(closed,3);
 connectionFails=true;tested=await service.test(2,'planlama');assert.equal(tested.ok,false);assert(!JSON.stringify(tested).includes(password));
 for(const patch of [{database:'MikroDB_V16_SBACNC'},{database:'bad;database'},{port:0},{port:65536},{server:'sql;DROP TABLE x'},{revision:-1},{cipher:'injected'}])await assert.rejects(()=>service.save({...saved.settings,...patch},'planlama'),e=>e.getStatus()===400);
 const named=sqlConnectionOptions({...saved.settings,server:'HOST\\INSTANCE'},'x');assert.equal(named.server,'HOST');assert.equal(named.options.instanceName,'INSTANCE');assert(!('port' in named));
 console.log('PASS: legacy settings with CRLF / blank-password preservation / exact new passwords, DPAPI, masked status, preserved/changed password, revision checks, validated target, host/port/instance, SELECT-only test, closed pools, redacted failures and role guards. No Mikro connection or real settings changed.');
}finally{await rm(dir,{recursive:true,force:true});}
