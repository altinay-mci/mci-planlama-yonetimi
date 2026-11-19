import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,readdir,unlink,rmdir} from 'node:fs/promises';
import {SalesViewPreferencesController} from '../apps/api/dist/sales-view-preferences.controller.js';
import {ViewPreferencesController} from '../apps/api/dist/view-preferences.controller.js';
import {defaultSalesView,validSalesView,clampSalesWidth} from '../packages/core/dist/sales-view-preferences.js';
const folder='.local/tests/sales-view-'+randomUUID();await mkdir(folder,{recursive:true});
const config=JSON.parse(await readFile('.local/lan/config.json','utf8')),users=config.users.filter(u=>u.roles.includes('planlama')).slice(0,2);assert.equal(users.length,2);
const make=()=>{const c=new SalesViewPreferencesController();c.file=key=>folder+'/'+createHash('sha256').update(key).digest('hex')+'.json';return c};
try{
 const c=make();assert.notEqual(new SalesViewPreferencesController().file('same-user'),new ViewPreferencesController().file('same-user'));
 await assert.rejects(c.get('arge',users[0].username));await assert.rejects(c.get('planlama','unknown-test-user'));
 const initial=await c.get('planlama',users[0].username);assert.deepEqual(initial.preferences,defaultSalesView());
 const prefs={...defaultSalesView(),visible:['order','customer','remaining','status'],widths:{...defaultSalesView().widths,customer:670,production:390}};
 assert(validSalesView(prefs));assert(!validSalesView({...prefs,visible:[]}));assert(!validSalesView({...prefs,visible:['order','order']}));assert(!validSalesView({...prefs,visible:['foreign']}));assert(!validSalesView({...prefs,widths:{...prefs.widths,customer:10000}}));assert(!validSalesView({...prefs,username:'another-user'}));assert.equal(clampSalesWidth('customer',1),180);assert.equal(clampSalesWidth('customer',99999),1000);
 await assert.rejects(c.save({revision:0,preferences:prefs,username:users[1].username},'planlama',users[0].username));
 await c.save({revision:0,preferences:prefs},'planlama',users[0].username);
 const reopened=await make().get('planlama',users[0].username);assert.deepEqual(reopened.preferences,prefs);assert.equal(reopened.revision,1);
 const second=await make().get('planlama',users[1].username);assert.deepEqual(second.preferences,defaultSalesView());
 await assert.rejects(c.save({revision:0,preferences:defaultSalesView()},'planlama',users[0].username),/başka bir sekmede/);
 await c.save({revision:0,preferences:{...defaultSalesView(),visible:['customer']}},'planlama',users[1].username);assert.deepEqual((await make().get('planlama',users[0].username)).preferences,prefs);
 console.log('PASS: sales column widths/visibility survive reopening, separate users and planning screen; last-column and invalid-width guards; stale edits rejected. Real preferences unchanged.');
}finally{for(const f of await readdir(folder))await unlink(folder+'/'+f);await rmdir(folder)}
