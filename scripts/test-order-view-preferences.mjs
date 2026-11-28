import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,readdir,unlink,rmdir} from 'node:fs/promises';
import {ViewPreferencesController} from '../apps/api/dist/view-preferences.controller.js';
import {defaultOrderView,validOrderView,clampOrderWidth,upgradeOrderView} from '../packages/core/dist/order-view-preferences.js';
const folder='.local/tests/view-prefs-'+randomUUID();await mkdir(folder,{recursive:true});
const config=JSON.parse(await readFile('.local/lan/config.json','utf8')),users=config.users.filter(u=>u.roles.includes('planlama')).slice(0,2);assert.equal(users.length,2);
const make=()=>{const c=new ViewPreferencesController();c.file=key=>folder+'/'+createHash('sha256').update(key).digest('hex')+'.json';return c};
const controller=make();
try{
 await assert.rejects(controller.get('arge',users[0].username));await assert.rejects(controller.get('planlama','unknown-test-user'));
 const old={version:1,visible:['product','remaining','finished'],widths:{order:130,product:410,remaining:80,finished:160,semi:160,blank:160}};const upgraded=upgradeOrderView(old);assert(validOrderView(upgraded));assert.equal(upgraded.widths.product,410);assert(!upgraded.visible.includes('semi'));assert(upgraded.visible.includes('semiProduction'));assert.deepEqual(upgradeOrderView(upgraded),upgraded);
 const defaults=await controller.get('planlama',users[0].username);assert.equal(defaults.revision,0);assert(validOrderView(defaults.preferences));
 const prefs={...defaultOrderView(),visible:['order','product','remaining','semi'],widths:{...defaultOrderView().widths,product:410,semi:220}};
 assert(validOrderView({...prefs,visible:['order']}));assert(!validOrderView({...prefs,visible:[]}));assert(!validOrderView({...prefs,widths:{...prefs.widths,product:9999}}));assert(!validOrderView({...prefs,visible:['product','product']}));assert.equal(clampOrderWidth('product',-1),190);assert.equal(clampOrderWidth('product',9999),700);
 await assert.rejects(controller.save({revision:0,preferences:prefs,username:users[1].username},'planlama',users[0].username));
 await controller.save({revision:0,preferences:prefs},'planlama',users[0].username);
 const reopened=await make().get('planlama',users[0].username);assert.deepEqual(reopened.preferences,prefs);assert.equal(reopened.revision,1);
 const second=await make().get('planlama',users[1].username);assert.deepEqual(second.preferences,defaultOrderView());assert.equal(second.revision,0);
 await assert.rejects(controller.save({revision:0,preferences:defaultOrderView()},'planlama',users[0].username),/başka bir sekmede/);assert.deepEqual((await controller.get('planlama',users[0].username)).preferences,prefs);
 await controller.save({revision:0,preferences:{...defaultOrderView(),visible:['product']}},'planlama',users[1].username);assert.deepEqual((await controller.get('planlama',users[0].username)).preferences,prefs);
 console.log('PASS: kullanıcı hesapları ayrı, yeniden açmada kalıcı genişlik/gizleme, kimlik gövdeden seçilemez, rol/kullanıcı doğrulama, eski sekme yazma engeli ve boyut sınırları. Gerçek kullanıcı tercihleri değiştirilmedi.');
}finally{for(const f of await readdir(folder))await unlink(folder+'/'+f);await rmdir(folder)}
