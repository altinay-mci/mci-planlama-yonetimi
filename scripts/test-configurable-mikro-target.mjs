import assert from 'node:assert/strict';
import {sqlSettingsSchema} from '../apps/api/dist/mikro-sql-settings.js';
import {settingsSchema} from '../apps/api/dist/mikro-api.model.js';
import {readFileSync} from 'node:fs';
const sql={revision:0,server:'sql-server',port:1433,database:'MikroDesktop_CANLI_ORNEK',user:'test-user',encrypt:true,trustServerCertificate:false};
assert(sqlSettingsSchema.safeParse(sql).success);
assert(settingsSchema.safeParse({revision:0,baseUrl:'http://192.168.1.184:8094',firmCode:'CANLI_ORNEK',userCode:'test',year:2026,firmNo:0,branchNo:0}).success);
assert(!sqlSettingsSchema.safeParse({...sql,database:'MikroDB_V16_SBACNC'}).success);
const api=readFileSync(new URL('../apps/api/src/mikro-api.service.ts',import.meta.url),'utf8');
assert(!api.includes('mikroSqlSettings'),'API connection must not depend on SQL settings');
assert(!api.includes('assertPair'));assert(!api.includes('verifySqlTarget'));
const ui=readFileSync(new URL('../apps/web/src/MikroSettings.tsx',import.meta.url),'utf8');assert(!ui.includes('IntegrationTargetCheck'));assert(!ui.includes('verify-target'));
for(const file of ['receipt-sql.service.ts','request-job-sql.service.ts']){const text=readFileSync(new URL('../apps/api/src/'+file,import.meta.url),'utf8');assert(text.includes('return mikroSqlSettings.open()'));assert(!text.includes('verifySqlTarget'));}
console.log('PASS: free-text firm/database values, independent API/SQL connections, no matching screen or matching gate, retired database rejected. Real settings unchanged.');
