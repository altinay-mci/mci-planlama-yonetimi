// Read-only inspection. Does not change the Mikro target or send business writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import {X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import data from '../apps/api/dist/database.js';
const checks=[];
const record=(name,status,detail)=>checks.push({name,status,detail});
const json=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const exists=async file=>{try{await fs.access(file);return true}catch{return false}};
for(const file of ['apps/api/dist/main.js','apps/web/dist/index.html','.env','.local/auth/users.json','.local/lan/server.pfx'])record(file,await exists(file)?'PASS':'BLOCKED','Required local release asset');
const app=await fs.readFile('apps/web/src/App.tsx','utf8'),main=await fs.readFile('apps/api/src/main.ts','utf8');
record('production-only scope',!app.includes('import SalesOperations')&&!app.includes('import ManagementSales')&&!main.includes('ManagementSalesService')?'PASS':'BLOCKED','Sales UI and periodic collector must be unregistered');
try{const users=(await json('.local/auth/users.json')).users;record('active administrator',users.some(u=>u.active&&u.department==='yonetim')?'PASS':'BLOCKED','User passwords and names omitted');const legacy=users.filter(u=>u.active&&!u.mustChangePassword);record('password rollout','REVIEW',`${legacy.length} active accounts are not awaiting a forced password change; review intended live accounts`)}catch{record('user store','BLOCKED','Cannot validate user store')}
try{const cert=new X509Certificate(await fs.readFile('.local/lan/server-cert.pem'));record('HTTPS certificate expiry',Date.parse(cert.validTo)>Date.now()+30*86400000?'PASS':'BLOCKED',cert.validTo);record('client certificate trust','REVIEW','Certificate must be trusted on each intended workstation')}catch{record('HTTPS certificate','BLOCKED','Certificate unavailable or invalid')}
try{const s=(await json('.local/mikro-api/settings.json')).settings;record('Mikro production target','BLOCKED',s.firmCode==='SBACNC_TEST'?'Configured target is SBACNC_TEST; real firm and SQL target must be approved and adapted together':'Target differs from current test-firm code guards; validate before activation')}catch{record('Mikro configuration','BLOCKED','Missing saved configuration')}
try{await data.initialize();record('application SQL connection','PASS','Connected without exposing credentials');record('SQL migrations',await data.showMigrations()?'BLOCKED':'PASS','Pending migrations must be applied before release');const rows=await data.query('SELECT COUNT_BIG(*) n FROM Product');record('product rows','PASS',String(rows[0].n));}catch(e){record('application database','BLOCKED',String(e.message).replace(/password[^\s,;]*/ig,'[redacted]'))}finally{if(data.isInitialized)await data.destroy()}
const backupScript=await fs.readFile('scripts/prepare-server-transfer.ps1','utf8');record('backup includes user authority',backupScript.includes("@('auth','lan'")?'PASS':'BLOCKED','SQL backup alone does not contain authentication files');
record('restore drill','REVIEW','Create fresh COPY_ONLY backup, restore to isolated database and compare counts; document external backup destination');
record('unattended startup','REVIEW','Verify Windows service/task and recovery after reboot on the chosen permanent server');
record('Mikro production backup','REVIEW','Arrange backup of the real Mikro database with its administrator; application backup does not cover Mikro');
const dirty=execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim().split('\n').filter(Boolean).length;record('release version','REVIEW',`${dirty} pending worktree entries; keep an exact release source archive (no push performed)`);
const report={checkedAt:new Date().toISOString(),ready:!checks.some(c=>c.status!=='PASS'),checks};
const output=path.resolve('.local/release-readiness.json');await fs.writeFile(output,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
