import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SCHOOL,isSchool,schoolRows} from '../custom_components/haushalt_planer/static/school-calendar.js';

const zone='Europe/Berlin',de=(a,b)=>a,days=(from,n)=>Array.from({length:n},(_,i)=>new Date(Date.parse(from+'T12:00:00Z')+i*864e5).toISOString().slice(0,10));
const example=JSON.parse(readFileSync(new URL('fixtures/timetable-example.json',import.meta.url),'utf8')).de.timetables,school=example.find(x=>x.person==='m');
const work=more=>({id:'w',kind:'parents',subject:'',title:'',date:'2027-01-21',until:'',start:'19:00',end:'20:30',room:'Aula',note:'',...more}),off=more=>({id:'o',group:'',date:'2027-01-15',until:'',kind:'free',slot:'',subject:'',title:'Fortbildung',room:'',teacher:'',note:'',bring:'',start:'',end:'',...more});
const plan=(more={})=>({...structuredClone(school),work:[],changes:[],...more,show:{...school.show,rooms:true,family:true,...more.show}});
const panel=(plans,more={})=>({data:{preferences:{timetable_enabled:true},timetables:plans,people:[{id:'m',name:'Mila'},{id:'g',name:'Ben'}]},filter:'',...more});
const rows=(p,from='2027-01-11',n=14,...rest)=>schoolRows(p,de,days(from,n),zone,...rest);

test('a school date has its time, its room and its person, and winter and summer time are kept apart',()=>{
 const [x]=rows(panel([plan({work:[work()]})]));assert.ok(isSchool(x));assert.equal(x.calendar,SCHOOL);assert.deepEqual([x.summary,x.start,x.end,x.who,x.room,x.off],['Elternabend','2027-01-21T18:00:00.000Z','2027-01-21T19:30:00.000Z',['Mila'],'Aula',false]);
 assert.equal(rows(panel([plan({work:[work({date:'2027-06-10'})]})]),'2027-06-07',7)[0].start,'2027-06-10T17:00:00.000Z');
});
test('several days are one entry, also over the edge of what is shown',()=>{
 const p=panel([plan({work:[work({kind:'trip',date:'2027-01-14',until:'2027-01-19',start:'',end:''})]})]);
 for(const [from,n] of [['2027-01-11',14],['2027-01-18',7],['2027-01-11',4]]){const out=rows(p,from,n);assert.equal(out.length,1);assert.deepEqual([out[0].start,out[0].end],['2027-01-14','2027-01-20'])}
 assert.equal(rows(p,'2027-01-20',7).length,0);
});
test('one day off for two children is one entry with both names, and the filter for a person splits it',()=>{
 const p=panel([plan({changes:[off({group:'g'})]}),plan({id:'f'.repeat(32),person:'g',changes:[off({group:'g'})]})]);
 let out=rows(p);assert.equal(out.length,1);assert.deepEqual(out[0].who.slice().sort(),['Ben','Mila']);assert.equal(out[0].off,true);
 p.filter='g';out=rows(p);assert.deepEqual(out.map(x=>x.who),[['Ben']]);p.filter='x';assert.equal(rows(p).length,0);
});
test('nothing twice, nothing hidden, and the filters of the calendar count',()=>{
 const p=panel([plan({work:[work()],changes:[off()]})]);
 assert.deepEqual(rows(p,undefined,undefined,{},[{summary:'Elternabend',start:'2027-01-21T19:00:00+01:00'},{summary:'fortbildung',start:'2027-01-15'}]),[]);
 assert.equal(rows(p,undefined,undefined,{},[{summary:'Elternabend',start:'2027-01-20T19:00:00+01:00'}]).length,2);
 assert.deepEqual(rows(p,undefined,undefined,{query:'ELTERN'}).map(x=>x.kind),['parents']);assert.equal(rows(p,undefined,undefined,{query:'mila'}).length,2);
 for(const filter of [{kind:'tasks'},{source:'calendar.family'},{scope:'private'}])assert.equal(rows(p,undefined,undefined,filter).length,0);
 assert.equal(rows(panel([plan({work:[work()],changes:[off()],show:{family:false}})])).length,0);assert.equal(rows(panel([])).length,0);
 assert.equal(rows(panel([plan({work:[work()],show:{rooms:false}})]))[0].room,'');
});
