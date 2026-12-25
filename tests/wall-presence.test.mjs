import test from 'node:test';
import assert from 'node:assert/strict';
import {cardFits,drift,homePeople,isAway,moving,presenceKey,saverPlace,sensing} from '../custom_components/haushalt_planer/static/wall-presence.js';
const house=(states,people=[{id:'a',entity:'person.a'},{id:'b',entity:'person.b'},{id:'c'}])=>({data:{people},hass:{states:Object.fromEntries(Object.entries(states).map(([k,state])=>[k,{state}]))}});
test('only somebody who is surely out is away',()=>{
 const p=house({'person.a':'not_home','person.b':'unknown','person.w':'Work'});assert.equal(isAway(p,'person.a'),true);assert.equal(isAway(p,'person.w'),true);for(const x of ['person.b','person.gone',undefined])assert.equal(isAway(p,x),false);
 assert.deepEqual(homePeople(p,{home_only:true},p.data.people).map(x=>x.id),['b','c']);assert.equal(homePeople(p,{},p.data.people).length,3);
 const empty=house({'person.a':'not_home'},[{id:'a',entity:'person.a'}]);assert.equal(homePeople(empty,{home_only:true},empty.data.people).length,1);
});
test('a card with a rule waits for its people and the display hears about it',()=>{
 const o={home_cards:{shopping:['person.a','person.b']}},out=house({'person.a':'not_home','person.b':'not_home'}),back=house({'person.a':'home','person.b':'not_home'});
 assert.equal(cardFits(out,o,'shopping'),false);assert.equal(cardFits(back,o,'shopping'),true);assert.equal(cardFits(out,o,'meals'),true);assert.notEqual(presenceKey(out,o),presenceKey(back,o));assert.equal(presenceKey(out,{}),'');
});
test('movement needs a working sensor',()=>{
 const o={motion:['binary_sensor.x','binary_sensor.y']};assert.equal(moving(house({'binary_sensor.y':'on'}),o),true);assert.equal(sensing(house({'binary_sensor.x':'off'}),o),true);assert.equal(sensing(house({'binary_sensor.x':'unavailable'}),o),false);assert.equal(moving(house({}),{}),false);
});
test('the picture moves a little and comes back',()=>{
 const all=Array.from({length:24},(_,i)=>drift(i*120000));assert.ok(all.flat().every(x=>Number.isInteger(x)&&Math.abs(x)<=4));assert.ok(new Set(all.map(String)).size>=16);assert.deepEqual(drift(24*120000),drift(0));
 assert.equal(saverPlace('center',1000,1000),'center');assert.equal(saverPlace('center-left',121000,1000),'top-left');assert.equal(new Set(Array.from({length:9},(_,i)=>saverPlace('center',i*120000,0))).size,9);
});
