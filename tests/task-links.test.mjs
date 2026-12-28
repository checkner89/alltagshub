import test from 'node:test';
import assert from 'node:assert/strict';
import {relation,setRelation,circles,suggestions} from '../custom_components/haushalt_planer/static/task-links.js';
const list=()=>[{id:'d',name:'Staub wischen'},{id:'v',name:'Saugen'},{id:'m',name:'Böden wischen'},{id:'x',name:'Müll rausbringen'}];

test('a link reads the same from both sides and leaves nothing behind when it is removed',()=>{
 const [dust,vacuum,mop]=list();
 for(const [value,back] of [['before-day','after-day'],['before','after'],['after','before'],['after-day','before-day'],['day','day']]){
  setRelation(mop,vacuum,value);assert.equal(relation(mop,vacuum),value);assert.equal(relation(vacuum,mop),back);
  setRelation(mop,vacuum,'');assert.equal(relation(mop,vacuum),'');assert.deepEqual([mop.depends_on,vacuum.depends_on,mop.same_day].flatMap(x=>x||[]),[]);
 }
 assert.equal(relation(dust,vacuum),'');
});
test('two tasks can never wait for each other, also not around a corner',()=>{
 const tasks=list(),[dust,vacuum,mop]=tasks;setRelation(vacuum,dust,'before');setRelation(mop,vacuum,'before-day');
 assert.equal(circles(tasks,dust,mop,'before'),true);assert.equal(circles(tasks,mop,dust,'before'),false);assert.equal(circles(tasks,dust,mop,'day'),false);assert.equal(circles(tasks,vacuum,dust,'after'),false,'turning a link around is fine');
});
test('the usual order is offered in the languages of the app and never set by itself',()=>{
 const pick=(name,...others)=>{const tasks=[name,...others].map((n,i)=>({id:String(i),name:n}));return suggestions(tasks,tasks[0]).map(x=>x.other.name+' '+x.value)};
 assert.deepEqual(pick('Böden wischen','Saugen','Müll rausbringen'),['Saugen before-day']);assert.deepEqual(pick('Saugen','Staub wischen'),['Staub wischen before']);
 for(const [mop,vacuum] of [['Mop the floors','Vacuum'],['Passer la serpillière','Passer l’aspirateur'],['Dweilen','Stofzuigen'],['Vaske gulv','Støvsuge'],['Fregar','Pasar la aspiradora'],['Moppa golvet','Dammsuga']])assert.deepEqual(pick(mop,vacuum),[vacuum+' before-day'],mop);
 assert.deepEqual(pick('Böden wischen','Staub wischen','Saugen'),['Saugen before-day'],'the closest pair first');
 assert.deepEqual(pick('Müll rausbringen','Saugen'),[]);assert.deepEqual(pick('Saugen','Geschirr spülen'),[]);
 const tasks=list();setRelation(tasks[2],tasks[1],'day');assert.deepEqual(suggestions(tasks,tasks[2]).map(x=>x.other.id),['d']);
});
