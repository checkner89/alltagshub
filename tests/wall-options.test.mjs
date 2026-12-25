import test from 'node:test';import assert from 'node:assert/strict';
import {countdownRows,dayPart,partCards,wallOptions,within} from '../custom_components/haushalt_planer/static/wall-cards.js';
import {wallTemplate} from '../custom_components/haushalt_planer/static/wall-setup.js';
test('a display follows the default display until it sets something itself',()=>{
 const prefs={wall_idle:10,wall_night:false,wall_options:{night_dim:30,rest_first:true,done_tasks:'hide'}};
 const usual=wallOptions(prefs),own=wallOptions(prefs,{options:{done_tasks:'list'}});
 assert.deepEqual([usual.idle,usual.night,usual.night_dim,usual.rest_first,usual.done_tasks],[10,false,30,true,'hide']);
 assert.deepEqual([own.idle,own.night,own.night_dim,own.rest_first,own.done_tasks],[10,false,30,false,'list'],'the picture frame at the start is not handed on');
 assert.deepEqual([wallOptions({}).idle,wallOptions({}).night,wallOptions(undefined).night_from],[5,true,'22:00']);
});
test('a span may run over midnight and the end does not belong to it',()=>{
 assert.deepEqual(['21:59','22:00','23:59','00:00','05:59','06:00'].map(x=>within('22:00','06:00',x)),[false,true,true,true,true,false]);assert.deepEqual(['06:00','08:59','09:00'].map(x=>within('06:00','09:00',x)),[true,true,false]);
});
test('the cards change with the time of day, and a switched off module stays away',()=>{
 const o={parts:{morning:{from:'06:00',to:'09:00',cards:['tasks','timetable','weather']},evening:{from:'18:00',to:'22:00',cards:[]}}};
 assert.deepEqual(['05:59','06:00','12:00','19:00'].map(x=>dayPart(o,x)),['','morning','','evening']);
 assert.deepEqual(partCards(o,'morning',{timetable_enabled:false}).includes('timetable'),false);assert.ok(partCards(o,'morning',{timetable_enabled:true}).includes('timetable'));
 assert.deepEqual(partCards(o,'evening',{}),[]);assert.equal(partCards(o,'',{}),null);
});
test('countdowns: past days go, yearly ones come back, the 29th of February too',()=>{
 const rows=countdownRows([{title:'Urlaub',date:'2027-02-01'},{title:'Vorbei',date:'2027-01-01'},{title:'Geburtstag',date:'2015-01-10',yearly:true},{title:'Schalttag',date:'2024-02-29',yearly:true},{title:'Heute',date:'2027-01-12'}],'2027-01-12');
 assert.deepEqual(rows.map(x=>[x.title,x.date,x.days]),[['Heute','2027-01-12',0],['Urlaub','2027-02-01',20],['Schalttag','2027-02-28',47],['Geburtstag','2028-01-10',363]]);assert.deepEqual(countdownRows(undefined,'2027-01-12'),[]);
});
test('every template is complete and does not switch on weather without a weather entity',()=>{
 for(const kind of ['family','kitchen','calendar','frame','kids']){const x=wallTemplate(kind,{});assert.ok(x.settings.wall_clock,kind);assert.equal(x.settings.wall_weather,false,kind);assert.equal(new Set(x.order).size,x.order.length,kind)}
 const x=wallTemplate('family',{},{'weather.home':{},'light.a':{}});assert.deepEqual([x.settings.wall_weather,x.settings.wall_weather_entity],[true,'weather.home']);
 assert.equal(wallTemplate('kids',{wall_accessibility:{contrast:true}}).accessibility.contrast,true,'what the household needs stays');
});
