import test from 'node:test';
import assert from 'node:assert/strict';
import {breakRows,doable,DONE_STEP,fitting,helpWanted,latestDone,newTaskNotice,othersToday,taskGroup,tomorrowRows,toggleBreak,wellAgain,why} from '../custom_components/haushalt_planer/static/task-help.js';

const today='2026-12-02',row=(id,x={})=>({id,task:x.task||id,name:id,date:today,person:'a',minutes:10,...x}),tr=(de,en)=>en;
const data=(rows,x={})=>({today,self_person:'a',people:[{id:'a',name:'Alex'},{id:'b',name:'Bea'}],tasks:[],rows,...x});

test('a short break offers own and free tasks that fit, the urgent ones first',()=>{
 const d=data([row('later',{date:'2026-12-04'}),row('long',{minutes:40}),row('high',{priority:'high',minutes:12}),row('theirs',{person:'b'}),row('free',{person:''}),row('done',{done:true}),row('blocked',{dependency_blockers:['x']}),row('device',{assignment_kind:'device'}),row('free-later',{person:'',date:'2026-12-04'})]);
 assert.deepEqual(doable(d,()=>true).map(x=>x.id),['high','long','free','later']);
 assert.deepEqual(doable(d,()=>false).map(x=>x.id),['high','long','later']);
 assert.deepEqual(fitting(doable(d,()=>true),30).map(x=>x.id),['high','free']);
 assert.deepEqual(fitting([row('1',{task:'t'}),row('2',{task:'t'})],60).map(x=>x.id),['1'],'the same task only once');
 // Ticking one of them keeps the choice as it was.
 const p={data:d};toggleBreak(p,30,()=>true);d.rows=d.rows.map(x=>x.id==='high'?{...x,done:true}:x);assert.deepEqual(breakRows(p).map(x=>x.id),['high','free']);toggleBreak(p,30,()=>true);assert.equal(p.taskBreak,null);
});
test('every assignment has a reason in plain words',()=>{
 const people=[{id:'a',name:'Alex'},{id:'b',name:'Bea',sick:[{start:today,end:today}]}],info={week_before:20,day_before:5,rotations:2,choices:2};
 const say=(x,task={})=>why(row('t',x),data([],{people,tasks:[{id:'t',...task}]}),tr).reason;
 assert.match(say({person:''}),/^Nobody/);assert.match(say({manual:true}),/by hand/);
 assert.match(say({assignment_reason:'substitute'},{fixed:'b'}),/is ill/);
 assert.match(say({},{fixed:'a'}),/always yours/);assert.match(say({person:'b'},{fixed:'b'}),/always goes to this person/);
 assert.match(say({allocation_info:{...info,home:true}}),/works from home/);
 assert.match(say({allocation_info:info},{allocation:'rotation'}),/turns/);assert.match(say({allocation_info:{...info,choices:1}}),/Only you/);assert.match(say({allocation_info:info}),/least to do/);
 assert.deepEqual(why(row('t',{allocation_info:info}),data([]),tr).facts.map(x=>x[1]),['20 min','5 min']);
});
test('tasks of somebody who is ill are shown to the others only',()=>{
 const people=[{id:'a',name:'Alex'},{id:'b',name:'Bea',sick:[{start:today,end:'2026-12-03'}]}],rows=[row('1',{task:'t',person:''}),row('2',{task:'t',person:'',date:'2026-12-04'}),row('3',{task:'u',person:''}),row('4',{task:'t',person:'',done:true})],tasks=[{id:'t',fixed:'b'},{id:'u',fixed:''}];
 assert.deepEqual(helpWanted(data(rows,{people,tasks})).map(x=>x.id),['1']);
 assert.deepEqual(helpWanted(data(rows,{people,tasks,self_person:'b'})),[]);
});
test('well again ends yesterday, or takes the entry away when it began today',()=>{
 assert.equal('new' in wellAgain('a',{start:today,end:'2026-12-05'},today),false);
 assert.equal(wellAgain('a',{start:'2026-11-30',end:'2026-12-05'},today).new.end,'2026-12-01');
});

test('tomorrow can be done today, also from Sunday to Monday',()=>{
 const sunday='2026-12-27',vac=row('vac',{date:'2026-12-28'}),d=data([row('now',{date:sunday}),row('mon',{date:'2026-12-28',priority:'high'})],{today:sunday,next_rows:[vac,row('theirs',{person:'b',date:'2026-12-28'}),row('done',{date:'2026-12-28',done:true}),row('late',{date:'2026-12-29'})]});
 assert.deepEqual(tomorrowRows(d).map(x=>x.id),['mon','vac']);assert.deepEqual(tomorrowRows(d,'b').map(x=>x.id),['theirs']);assert.deepEqual(tomorrowRows(d,'').map(x=>x.id),['mon','theirs','vac']);
 assert.deepEqual(tomorrowRows(data([],{self_person:null})),[]);assert.deepEqual(tomorrowRows({}),[]);assert.ok(doable(d,()=>true).some(x=>x.id==='vac'));
});
test('what is done comes latest first, ten at a time, and others stay in their own closed group',()=>{
 const done=Array.from({length:12},(_,i)=>row('d'+i,{done:true,completed_at:'2026-12-02T'+String(i+8).padStart(2,'0')+':00:00Z'})),sorted=latestDone([row('old',{done:true,date:'2026-11-30'}),...done]);
 assert.deepEqual([sorted[0].id,sorted.at(-1).id],['d11','old']);const p={taskFolds:[]},show=limit=>taskGroup(p,tr,{key:'done',name:'Done',rows:sorted,folded:true,limit},r=>`<i>${r.id}</i>`);
 const html=show(DONE_STEP);assert.equal((html.match(/<i>/g)||[]).length,10);assert.match(html,/Show More \(3\)/);assert.doesNotMatch(html,/ open>/);assert.doesNotMatch(show(20),/Show More/);p.taskFolds=['done'];assert.match(show(10),/ open>/);
 assert.deepEqual(othersToday(data([row('mine'),row('b',{person:'b'}),row('free',{person:''}),row('b2',{person:'b',date:'2026-12-03'}),row('b3',{person:'b',done:true})])).map(x=>x.id),['b']);
});
test('after a new task it says who has it and when',()=>{
 const d=data([row('r',{task:'new',person:'b',person_name:'Bea'})],{tasks:[{id:'old'},{id:'new'}]}),say=()=>newTaskNotice(d,new Set(['old']),tr,x=>'on '+x);
 assert.equal(say(),' Today with Bea.');d.rows[0].person='a';assert.equal(say(),' Today with you.');Object.assign(d.rows[0],{date:'2026-12-03',person:''});assert.equal(say(),' Tomorrow.');d.rows[0].date='2026-12-06';assert.equal(say(),' on 2026-12-06.');
 assert.equal(newTaskNotice(d,new Set(['old','new']),tr,String),'');d.rows=[];assert.equal(say(),'');
});
