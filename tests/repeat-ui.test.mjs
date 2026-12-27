import test from 'node:test';
import assert from 'node:assert/strict';
import {followStart,nextRepeats,repeatChoice,repeatFields,repeatStyle,repeatSummary,setChoice,setEvery,setStyle,syncDays} from '../custom_components/haushalt_planer/static/repeat-ui.js';

const today='2026-12-16',de=x=>x; // a Wednesday
const make=(task={})=>{const t={id:'t',name:'Task',mode:'once',due_date:today,days:[0,1,2,3,4,5,6],count:1,...task};return [{data:{today},draft:{tasks:[t]},days:x=>x.days.map(d=>'<i data-day="'+d+'"></i>').join('')},t]};
const iso=rows=>rows.map(r=>r.map(n=>new Date(n*86400000).toISOString().slice(0,10)));
const text=html=>html.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();

test('a one-time task becomes weekly on the weekday of its date',()=>{
 const [p,t]=make({due_date:'2026-12-18'});setChoice(p,t,'weekly');
 assert.equal(t.mode,'weekly');assert.equal(t.start_date,'2026-12-18');assert.deepEqual(t.days,[4]);assert.equal(t.count,1);assert.equal(repeatStyle(p,t),'fixed');
 assert.deepEqual(iso(nextRepeats(t,today,'fixed').dates),[['2026-12-18','2026-12-18'],['2026-12-25','2026-12-25'],['2027-01-01','2027-01-01']]);
});
test('trying another choice and coming back loses nothing',()=>{
 const [p,t]=make();setChoice(p,t,'weekly');t.days=[0,3];syncDays(p,t);assert.equal(t.count,2);setEvery(p,t,'2');
 setChoice(p,t,'monthly');assert.equal(t.monthday,16);assert.equal(t.monthly_flexible,false);assert.equal(t.every,1);t.monthday=5;
 setChoice(p,t,'weekly');assert.deepEqual([t.days,t.count,t.every],[[0,3],2,2]);setChoice(p,t,'monthly');assert.equal(t.monthday,5);
 setChoice(p,t,'once');assert.equal(t.mode,'once');assert.equal(t.due_date,today);
});
test('yearly is stored as the monthly rule that older versions know',()=>{
 const [p,t]=make();setChoice(p,t,'yearly');assert.equal(t.mode,'monthly');assert.equal(t.monthly_unit,'years');assert.equal(repeatChoice(t),'yearly');
 assert.deepEqual(iso(nextRepeats(t,today,'fixed').dates).map(x=>x[0]),['2026-12-16','2027-12-16','2028-12-16']);
});
test('flexible asks for a number, fixed days for the days',()=>{
 const [p,t]=make();setChoice(p,t,'weekly');setStyle(p,t,'flexible');assert.equal(t.days.length,7);assert.equal(t.count,1);
 const flexible=repeatFields(p,t,de);assert.match(flexible,/data-field="count"/);t.count=3;setStyle(p,t,'fixed');assert.deepEqual(t.days,[2]);assert.equal(t.count,1);
 assert.doesNotMatch(repeatFields(p,t,de),/data-field="count"/);setStyle(p,t,'flexible');assert.equal(t.count,3);
 // Flexible periods begin today and never reach into the past.
 assert.deepEqual(iso(nextRepeats(t,today,'flexible').dates),[['2026-12-16','2026-12-20'],['2026-12-21','2026-12-27'],['2026-12-28','2027-01-03']]);
 // Once a week: the first time is the chosen day itself, after that the day is free again.
 assert.deepEqual(iso(nextRepeats({...t,count:1},today,'flexible').dates),[['2026-12-16','2026-12-16'],['2026-12-21','2026-12-27'],['2026-12-28','2027-01-03']]);
});
test('a rule of an older version keeps its meaning and is only shown',()=>{
 const [p,t]=make({mode:'weekly',days:[0,1,2],count:2,every:3,start_date:'2026-12-01'}),before=JSON.stringify(t);
 assert.equal(repeatStyle(p,t),'flexible');repeatFields(p,t,de);repeatSummary(p,t,de);assert.equal(JSON.stringify(t),before);
});
test('an unusual interval stays selectable, any other can be typed',()=>{
 const [p,t]=make({mode:'weekly',days:[2],every:7,start_date:today});assert.match(repeatFields(p,t,de),/<option value="7" selected>Alle 7 Wochen/);
 const [q,u]=make({mode:'weekly',days:[2],every:2,start_date:today});assert.doesNotMatch(repeatFields(q,u,de),/data-field="every"/);setEvery(q,u,'other');assert.match(repeatFields(q,u,de),/data-field="every"/);
});
test('weekday and day of the month move along with the start date',()=>{
 const [p,t]=make();setChoice(p,t,'weekly');let was=t.start_date;t.start_date='2026-12-20';followStart(p,t,was);assert.deepEqual(t.days,[6]);
 t.days=[0,6];syncDays(p,t);was=t.start_date;t.start_date='2026-12-22';followStart(p,t,was);assert.deepEqual(t.days,[0,6],'chosen days stay');
 const [q,u]=make();setChoice(q,u,'monthly');was=u.start_date;u.start_date='2026-12-31';followStart(q,u,was);assert.equal(u.monthday,31);
 assert.deepEqual(iso(nextRepeats(u,today,'fixed').dates).map(x=>x[0]),['2026-12-31','2027-01-31','2027-02-28']);
});
test('the sentence says when it happens and warns instead of guessing',()=>{
 const [p,t]=make();setChoice(p,t,'weekly');assert.match(text(repeatSummary(p,t,de)),/^Jede Woche · Mittwoch/);
 t.days=[];assert.equal(text(repeatSummary(p,t,de)),'Wähle mindestens einen Wochentag.');
 setChoice(p,t,'after');assert.match(text(repeatSummary(p,t,de)),/^1 Woche nach dem Erledigen/);
 const [q,u]=make({mode:'weekly',days:[0],count:1,every:99,start_date:today});assert.match(text(repeatSummary(q,u,de)),/1 bis 52/);
});
test('names from the draft are escaped',()=>{const [p,t]=make({id:'"><img src=x>'});setChoice(p,t,'weekly');assert.doesNotMatch(repeatFields(p,t,de),/<img/)});
