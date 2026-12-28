import test from 'node:test';
import assert from 'node:assert/strict';
import {chosen,personDay,profileOf} from '../custom_components/haushalt_planer/static/family-day.js';
const people=[{id:'a',name:'Alex'},{id:'m',name:'Mia'}];

test('a private profile belongs to the member with the same name, a pet or a family never does',()=>{
 const items=[{id:'1',name:' mia ',profile_type:'child'},{id:'2',name:'Alex',profile_type:'pet'},{id:'3',name:'Alex',profile_type:'family'}];
 assert.equal(profileOf(items,people[1]).id,'1');assert.equal(profileOf(items,people[0]),null);assert.equal(profileOf(undefined,people[0]),null);
});
test('the open profile decides who is chosen until somebody taps, and another account starts afresh',()=>{
 const p={hass:{user:{id:'u'}},data:{people,self_person:'a'},privateItems:[],privateId:''};
 assert.equal(chosen(p).id,'a');
 Object.assign(p,{privateItems:[{id:'1',name:'Mia',profile_type:'child'},{id:'2',name:'Bella',profile_type:'pet'}],privateId:'1'});assert.equal(chosen(p).id,'m');
 p.privateId='2';assert.equal(chosen(p),null);
 p.familyPick={user:'u',member:'a'};assert.equal(chosen(p).id,'a');
 p.familyPick={user:'other',member:'a'};assert.equal(chosen(p),null);
 p.familyPick={user:'u',member:'gone'};assert.equal(chosen(p),null);
});
test('the day of a person counts every task once and nothing of others or skipped',()=>{
 const row=(id,date,done=false,more={})=>({id,date,done,person:'a',name:id,...more});
 const day=personDay({today:'2026-10-06',overdue:[row('old','2026-10-01'),row('mon','2026-10-05')],rows:[row('mon','2026-10-05'),row('now','2026-10-06'),row('ok','2026-10-06',true),row('skip','2026-10-06',false,{skipped:true}),row('her','2026-10-06',false,{person:'m'}),row('later','2026-10-08')]},'a');
 assert.deepEqual([day.late,day.open,day.done].map(x=>x.map(r=>r.id)),[['old','mon'],['now'],['ok']]);assert.deepEqual(day.week,{done:1,all:4});
});
