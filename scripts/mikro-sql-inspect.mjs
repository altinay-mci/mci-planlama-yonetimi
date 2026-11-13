import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const require=createRequire(new URL('../apps/api/package.json',import.meta.url));
const sql=require('mssql');
const cfg=JSON.parse(await readFile('.local/mikro-sql/settings.json','utf8'));
if(cfg.server!=='192.168.1.184'||cfg.database!=='MikroDesktop_SBACNC_TEST')throw Error('Yalnız test hedefi kullanılabilir.');
const query=await readFile(process.argv[2],'utf8');
if(!/^SELECT\b/i.test(query.trim())||/;|--|\/\*|\b(INSERT|UPDATE|DELETE|DROP|ALTER|EXEC|INTO|MERGE|TRUNCATE)\b/i.test(query))throw Error('Yalnız SELECT.');
const d=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File','scripts/mikro-secrets.ps1','-Mode','Unprotect'],{input:cfg.cipher,encoding:'utf8',windowsHide:true});
if(d.status!==0)throw Error('SQL kimlik bilgisi açılamadı.');
const pool=await new sql.ConnectionPool({server:cfg.server,user:cfg.user,password:d.stdout.trimEnd(),database:cfg.database,options:{encrypt:true,trustServerCertificate:true},connectionTimeout:12000,requestTimeout:30000}).connect();
try{const db=await pool.request().query('SELECT DB_NAME() name');if(db.recordset[0]?.name!==cfg.database)throw Error('Hedef doğrulanamadı.');console.log(JSON.stringify((await pool.request().query(query)).recordset,null,2));}finally{await pool.close();}
