import test from 'node:test';
import assert from 'node:assert/strict';
import {monthGrid,moveEventDraft,commonFreeSlots} from '../custom_components/haushalt_planer/static/calendar-planner.js';
test('month grid includes complete Monday-Sunday weeks and leap day',()=>{
 const feb=monthGrid('2028-02-18');assert.equal(feb.start,'2028-01-31');assert.equal(feb.end,'2028-03-06');assert.equal(feb.days.length,35);assert.ok(feb.days.includes('2028-02-29'));
 const six=monthGrid('2026-03-15');assert.equal(six.days.length,42);
});
test('drop shifts all-day exclusive boundaries and local wall times',()=>{
 const a=moveEventDraft({start:'2026-12-30',end:'2027-01-02'},'2027-01-03','Europe/Berlin');assert.equal(a.start,'2027-01-03');assert.equal(a.end,'2027-01-06');
 const b=moveEventDraft({start:'2027-03-26T08:00:00Z',end:'2027-03-26T09:00:00Z'},'2027-03-29','Europe/Berlin');assert.equal(b.start,'2027-03-29T09:00');assert.equal(b.end,'2027-03-29T10:00');
});
test('availability respects two members, time zone, all-day events and incomplete sources',()=>{
 const base={day:'2027-01-08',people:[{id:'p'},{id:'q'}],selected:['p','q'],mapping:{p:['calendar.a'],q:['calendar.b']},duration:60,zone:'Europe/Berlin',from:8,to:12,rows:[{calendar:'calendar.a',start:'2027-01-08T07:00:00Z',end:'2027-01-08T08:00:00Z'},{calendar:'calendar.b',start:'2027-01-08T09:30:00Z',end:'2027-01-08T10:00:00Z'}]};
 assert.deepEqual(commonFreeSlots(base).map(s=>s.start.slice(11)),['09:00','09:30','11:00']);
 assert.deepEqual(commonFreeSlots({...base,incomplete:['calendar.b']}),[]);
 assert.deepEqual(commonFreeSlots({...base,people:[{id:'p',absences:[{start:'2027-01-08',end:'2027-01-08'}]},{id:'q'}]}),[]);
 assert.deepEqual(commonFreeSlots({...base,rows:[{calendar:'calendar.b',start:'2027-01-08',end:'2027-01-09'}]}),[]);
 assert.deepEqual(commonFreeSlots({...base,mapping:{p:['calendar.a'],q:[]}}),[]);
});

test('calendar redesign retains explicit filter discard and accessible navigation hooks',async()=>{
 const {readFile}=await import('node:fs/promises');
 const ui=await readFile(new URL('../custom_components/haushalt_planer/static/calendar-ui.js',import.meta.url),'utf8');
 const planner=await readFile(new URL('../custom_components/haushalt_planer/static/calendar-planner.js',import.meta.url),'utf8');
 assert.match(ui,/calendarFilterCancel/);
 assert.match(ui,/s\.filterDraft=\{\.\.\.filter\}/);
 assert.match(ui,/Terminansicht und Filter/);
 assert.match(planner,/familyMenuOpen/);
 assert.match(planner,/focus\(\{preventScroll:true\}\)/);
});

test('calendar filters never widen the source allowlist and respect the person mapping',async()=>{
 const {calendarProjection}=await import('../custom_components/haushalt_planer/static/calendar-ui.js');
 const panel={filter:'p',dashboardLayout:{calendars:{people:{p:['calendar.work','calendar.denied']}}}};
 const rows=[{calendar:'calendar.work',summary:'Work',private:false},{calendar:'calendar.denied',summary:'Other'},{calendar:'calendar.home',summary:'Home'},{calendar:'calendar.work',summary:'Personal',private:true}];
 const allowed=['calendar.home','calendar.work'];
 assert.deepEqual(calendarProjection(panel,rows,{scope:'private'},allowed),[rows[3]]);
 assert.deepEqual(calendarProjection(panel,rows,{scope:'shared'},allowed),[rows[0]]);
 assert.deepEqual(calendarProjection(panel,rows,{kind:'tasks'},allowed),[]);
});
