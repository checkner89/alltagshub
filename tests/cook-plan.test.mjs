import test from 'node:test';
import assert from 'node:assert/strict';
import {clock,earliest,startTimes} from '../custom_components/haushalt_planer/static/cook-plan.js';
const dish=(title,minutes)=>({title,minutes});
test('the longest dish starts first and all are ready together',()=>{
 const plan=startTimes(18*60,17*60,[dish('Rice',20),dish('Roast',55),dish('',10),dish('Bread',0)]);
 assert.deepEqual(plan.rows.map(x=>[x.at,x.title,x.in]),[['17:05','Roast',5],['17:40','Rice',40]]);assert.equal(plan.late,false);
});
test('too soon is said, and midnight is no trap',()=>{
 assert.equal(startTimes(18*60,17*60,[dish('Roast',90)]).late,true);
 const night=startTimes(30,23*60+30,[dish('Soup',45)]);assert.deepEqual([night.rows[0].at,night.rows[0].in,night.late],['23:45',15,false]);
 assert.equal(earliest(17*60+3,[dish('Roast',50)]),17*60+55);assert.equal(clock(24*60+5),'00:05');assert.equal(clock(-10),'23:50');
});
