import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {blocks,current,dayNamed,dayView,isoWeek,makeGrid,nextDay,readTable,weekOf,studyPlan,average,subjectGrade,agenda,readCalendar} from '../custom_components/haushalt_planer/static/timetable-days.js';
const cases=JSON.parse(readFileSync(new URL('fixtures/timetable-days.json',import.meta.url),'utf8')),plan=cases.plans[0];
test('a school day is worked out like on the server',()=>{assert.ok(cases.days.length>20);for(const x of cases.days)assert.deepEqual(dayView(cases.plans[x.plan],x.date,x.free?cases.free:null),x.view,x.date)});
test('calendar weeks and rotating weeks run over the turn of the year',()=>{
 assert.deepEqual(['2026-12-28','2027-01-03','2027-01-04','2027-12-31','2024-12-30','2021-01-03'].map(isoWeek),[53,53,1,52,1,53]);
 assert.deepEqual(['2027-01-04','2027-01-11','2027-01-17','2027-01-18','2026-12-20'].map(x=>weekOf(plan,x)),[1,0,0,1,0]);
});
test('double lessons become one block, a break keeps them apart',()=>{
 const own={...plan,changes:[],rotation:1,anchor:'2027-01-04',grid:[{id:'a',kind:'lesson',start:'08:00',end:'08:45'},{id:'b',kind:'lesson',start:'08:45',end:'09:30'},{id:'x',kind:'break',start:'09:30',end:'09:50'},{id:'c',kind:'lesson',start:'09:50',end:'10:35'}],cells:['a','b','c'].map(slot=>({week:-1,day:0,slot,subject:plan.subjects[0].id,room:'',teacher:'',note:'',start:'',end:''}))};
 assert.deepEqual(blocks(own,dayView(own,'2027-01-04')).map(x=>[x.start,x.end,x.slots.length]),[['08:00','09:30',2],['09:50','10:35',1]]);
 assert.equal(nextDay(own,'2027-01-04','07:00',null).date,'2027-01-04');assert.equal(nextDay(own,'2027-01-04','10:35',null).date,'2027-01-11');assert.equal(nextDay({...own,cells:[]},'2027-01-04','07:00',null),null);
});
test('the plan that counts today is chosen for each person',()=>{
 const p=(id,person,start,end)=>({id,person,start,end});
 assert.deepEqual(current([p('1','mia','2026-08-01','2027-01-31'),p('2','mia','2027-02-01',''),p('3','tom','2027-03-01',''),p('4','','2026-01-01','2026-07-01'),p('5','','2026-01-01','')],'2027-01-10').map(x=>x.id),['1','3','4','5']);
 assert.equal(current([p('1','mia','2026-08-01','2027-01-31'),p('2','mia','2027-02-01','')],'2027-02-10')[0].id,'2');
});
test('lesson times come from a few numbers and keep what is there',()=>{
 const grid=makeGrid();assert.deepEqual(grid.filter(x=>x.kind==='lesson').map(x=>x.start+'-'+x.end),['08:00-08:45','08:50-09:35','09:55-10:40','10:45-11:30','11:45-12:30','12:35-13:20']);
 const again=makeGrid({count:7,start:'07:45',gap:0,breaks:[]},grid);assert.deepEqual(again.slice(0,6).map(x=>x.id),grid.filter(x=>x.kind==='lesson').map(x=>x.id));assert.equal(again.length,7);assert.equal(makeGrid({start:'20:00',count:12}),null);
});
test('a pasted table is read with and without times and day names',()=>{
 assert.deepEqual(['Mo','Di.','MITTWOCH','Thu','vendredi','lör','Pause','m',''].map(dayNamed),[0,1,2,3,4,5,-1,-1,-1]);
 const a=readTable('Zeit\tMo\tDi\tMi\n8:00 - 8:45\tMathe (104)\tDeutsch\t\n08.50–09.35\tmathe\t-\t"Sport\nHalle"');
 assert.deepEqual([a.timed,a.days,a.subjects,a.slots[0]],[true,[0,1,2],['Mathe','Deutsch','Sport Halle'],{start:'08:00',end:'08:45'}]);assert.deepEqual(a.cells[0],{day:0,row:0,name:'Mathe',room:'104'});
 const b=readTable('1.;Mathe;Kunst\n2.;Deutsch / R2;');assert.deepEqual([b.timed,b.cells.map(x=>[x.day,x.row,x.name,x.room])],[false,[[0,0,'Mathe',''],[1,0,'Kunst',''],[0,1,'Deutsch','R2']]]);
 assert.deepEqual(readTable('Mathe,Kunst\nDeutsch,Sport').cells.map(x=>x.day),[0,1,0,1]);assert.equal(readTable('  \n '),null);
});

test('a study plan spreads the topics over the chosen days and keeps the last one to repeat',()=>{
 const steps=studyPlan({topics:['A','B','','C'],from:'2027-01-11',exam:'2027-01-18',days:[0,1,2,3,4],minutes:20,repeat:'Alles wiederholen'});
 assert.deepEqual(steps.map(x=>[x.date,x.text]),[['2027-01-11','A'],['2027-01-12','B'],['2027-01-13','C'],['2027-01-15','Alles wiederholen']]);
 assert.equal(studyPlan({topics:['A','B','C'],from:'2027-01-17',exam:'2027-01-18'}).every(x=>x.date==='2027-01-17'),true);
 assert.deepEqual(studyPlan({topics:['A'],from:'2027-01-18',exam:'2027-01-18'}),[]);assert.deepEqual(studyPlan({topics:[' '],from:'2027-01-11',exam:'2027-01-18'}),[]);
});
test('grades are weighted and nothing entered is not a zero',()=>{
 assert.equal(average([]),null);assert.equal(average([{grade:null,weight:1}]),null);assert.equal(average([{grade:1,weight:2},{grade:4,weight:1},{grade:null,weight:5}]),2);assert.equal(average([{grade:0,weight:1}]),0);
 const plan={work:[{subject:'m',grade:2,weight:1},{subject:'x',grade:5,weight:1}]};assert.equal(subjectGrade(plan,{id:'m',grade:null}),2);assert.equal(subjectGrade(plan,{id:'m',grade:1.3}),1.3);assert.equal(subjectGrade(plan,{id:'q',grade:null}),null);
});
test('the agenda sorts what is late, next and to be studied',()=>{
 const x=(id,date,more={})=>({id,date,start:'',done:false,steps:[],...more}),plan={work:[x('b','2027-01-20',{steps:[{date:'2027-01-12',done:false},{date:'2027-01-12',done:true},{date:'2027-01-15',done:false}]}),x('a','2027-01-10'),x('c','2027-01-13',{done:true}),x('d','2027-01-13')]},a=agenda(plan,'2027-01-13');
 assert.deepEqual([a.late.map(y=>y.id),a.next.map(y=>y.id),a.done.map(y=>y.id),a.study.length],[['a'],['d','b'],['c'],1]);
});
const ics=(...events)=>'BEGIN:VCALENDAR\r\n'+events.map(x=>'BEGIN:VEVENT\r\n'+x.join('\r\n')+'\r\nEND:VEVENT').join('\r\n')+'\r\nEND:VCALENDAR';
test('a calendar file gives the usual week, every other week and exams',()=>{
 const found=readCalendar(ics(
  ['SUMMARY:Vorlesung Statistik\\, Teil 1','DTSTART;TZID=Europe/Berlin:20270111T101500','DTEND;TZID=Europe/Berlin:20270111T114500','RRULE:FREQ=WEEKLY;UNTIL=20270405T000000Z','EXDATE;TZID=Europe/Berlin:20270118T101500','LOCATION:Hörsaal 1','BEGIN:VALARM','SUMMARY:Falsch','END:VALARM'],
  ['SUMMARY:Übung Statistik','DTSTART:20270119T130000Z','DURATION:PT1H30M','RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=5'],
  ...['20270113','20270120','20270127'].map(d=>['SUMMARY:Seminar Ethik mit einem Titel\r\n , der umbricht','DTSTART:'+d+'T080000','DTEND:'+d+'T093000']),
  ['SUMMARY:Klausur Statistik','DTSTART:20270218T090000','DTEND:20270218T110000','LOCATION:Aula'],['SUMMARY:Alte Klausur','DTSTART:20260218T090000','DTEND:20260218T110000'],
  ['SUMMARY:Einmal','DTSTART:20270201T090000','DTEND:20270201T110000'],['SUMMARY:Ausgefallen','STATUS:CANCELLED','DTSTART:20270201T090000','DTEND:20270201T110000']),{today:'2027-01-05',zone:'Europe/Berlin'});
 assert.deepEqual(found.events.map(x=>[x.name,x.day,x.start,x.end,x.week,x.type]),[['Vorlesung Statistik, Teil 1',0,'10:15','11:45',-1,'lecture'],['Übung Statistik',1,'14:00','15:30',1,'exercise'],['Seminar Ethik mit einem Titel, der umbricht',2,'08:00','09:30',-1,'seminar']]);
 assert.deepEqual([found.rotation,found.anchor,found.events[0].room,found.odd,found.clash,found.start],[2,'2027-01-11','Hörsaal 1',1,[],'2027-01-11']);
 assert.deepEqual(found.work.map(x=>[x.kind,x.title,x.date,x.start,x.room]),[['exam','Klausur Statistik','2027-02-18','09:00','Aula']]);
 assert.equal(readCalendar('hello',{today:'2027-01-05'}),null);
});
test('two courses at the same time are named instead of silently dropped',()=>{
 const rule='RRULE:FREQ=WEEKLY;COUNT=5',found=readCalendar(ics(['SUMMARY:A','DTSTART:20270111T100000','DTEND:20270111T120000',rule],['SUMMARY:B','DTSTART:20270111T110000','DTEND:20270111T130000',rule]),{today:'2027-01-05'});assert.deepEqual([found.events.length,found.clash],[1,['B']]);
});
