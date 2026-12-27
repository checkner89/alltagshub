import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationItems} from '../custom_components/haushalt_planer/static/organization-ui.js';
test('exact timed reminders use HA timezone; deduplicate task rows and omit completed reminders',()=>{const r={id:'a',title:'Due',date:'2026-12-01',time:'09:00',done:false,version:1};const data={rows:[{id:'t',name:'Task',date:'2026-11-30'}],overdue:[{id:'t',name:'Task',date:'2026-11-30'}],household_reminders:[r,{...r,id:'b',done:true}],inventory:[{id:'i',name:'Item',warranty_until:'2026-12-31'}]};const before=notificationItems(data,new Date('2026-12-01T07:59:00Z'),'Europe/Berlin');assert.equal(before.filter(x=>x.kind==='task').length,1);assert.equal(before.find(x=>x.key==='a').due,false);assert.equal(before.some(x=>x.key==='b'),false);assert.equal(notificationItems(data,new Date('2026-12-01T08:00:00Z'),'Europe/Berlin').find(x=>x.key==='a').due,true);});

import {currentReminder} from '../custom_components/haushalt_planer/static/organization-ui.js';
test('notification summary includes next week, omits empty pantry and invalidates completed or edited reminders',()=>{const now=new Date('2026-12-01T10:00:00Z'),r={id:'a',title:'Pickup',date:'2026-12-01',time:'09:00',done:false,version:1};const data={next_rows:[{id:'next',name:'Next Week',date:'2026-12-08'}],pantry:[{id:'empty',name:'Empty',quantity:0,expiry:'2026-12-02'},{id:'full',name:'Full',quantity:1,expiry:'2026-12-02'}],household_reminders:[r]};const list=notificationItems(data,now,'Europe/Berlin');assert.ok(list.some(x=>x.key==='next'));assert.ok(!list.some(x=>x.key==='empty'));assert.ok(list.some(x=>x.key==='full'));const popup=list.find(x=>x.key==='a');assert.equal(currentReminder(data,popup,now,'Europe/Berlin'),r);assert.equal(currentReminder({...data,household_reminders:[{...r,done:true}]},popup,now,'Europe/Berlin'),null);assert.equal(currentReminder({...data,household_reminders:[{...r,version:2}]},popup,now,'Europe/Berlin'),null);});

 test('postponement changes visibility without changing recurrence anchor',()=>{const r={id:'a',title:'Bins',date:'2026-12-01',snooze_date:'2026-12-02',time:'09:00',repeat:'weekly',done:false,version:2};const d={household_reminders:[r]};const item=notificationItems(d,new Date('2026-12-01T10:00:00Z'),'Europe/Berlin')[0];assert.equal(item.date,'2026-12-02');assert.equal(item.due,false);assert.equal(currentReminder(d,item,new Date('2026-12-01T10:00:00Z'),'Europe/Berlin'),null);assert.equal(currentReminder(d,item,new Date('2026-12-02T10:00:00Z'),'Europe/Berlin'),r)});

import {filterNotificationItems} from '../custom_components/haushalt_planer/static/organization-ui.js';
test('notification filtering excludes disabled modules and restricted snapshots',()=>{const now=new Date('2026-12-01T10:00:00Z'),d={rows:[{id:'t',name:'Task',date:'2026-12-01'}],maintenance:[{id:'m',name:'Service',due:'2026-12-01'}],pantry:[{id:'p',name:'Rice',expiry:'2026-12-02',quantity:1}],inventory:[{id:'w',name:'Warranty',warranty_until:'2026-12-02'}]};const rows=notificationItems(d,now);assert.equal(filterNotificationItems(rows,'warranty').length,1);assert.equal(filterNotificationItems(rows,'all').length,4);assert.deepEqual(notificationItems({...d,preferences:{maintenance_enabled:false,pantry_enabled:false}},now).map(x=>x.kind),['task']);assert.deepEqual(notificationItems({...d,access:{restricted:true}},now),[])});

import {lowStockParts} from '../custom_components/haushalt_planer/static/organization-ui.js';
test('low stock uses strict minimum and ignores legacy items without parts',()=>{assert.deepEqual(lowStockParts({}),[]);assert.deepEqual(lowStockParts({parts:[{name:'a',quantity:0,minimum:1},{name:'b',quantity:2,minimum:2},{name:'c',quantity:4,minimum:3}]}).map(x=>x.name),['a'])});

import {soonText} from '../custom_components/haushalt_planer/static/organization-ui.js';
test('a car service counts as due only once its day has come or the distance is reached (beta.9 audit)',()=>{
 const now=new Date('2027-01-02T10:00:00Z'),list=x=>notificationItems({preferences:{vehicles_enabled:true},vehicles:[{id:'v',name:'Car',services:[{id:'s',title:'Oil',...x}]}]},now,'Europe/Berlin').find(r=>r.kind==='vehicle');
 const soon=list({state:'soon',next_date:'2027-01-14',km_left:7850});assert.equal(soon.due,false);
 assert.match(soonText((de,en)=>en,soon.soon),/^Soon · .*14.* or in 7,850 km$/);
 assert.equal(list({state:'soon',next_date:'2027-01-02',km_left:7850}).due,true);
 assert.equal(list({state:'soon',next_date:'2027-03-01',km_left:0}).due,true);
 assert.equal(list({state:'overdue',next_date:'2026-12-01',km_left:null}).due,true);
});
